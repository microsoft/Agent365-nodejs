// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { McpToolServerConfigurationService, McpClientTool, Utility, MCPServerConfig, ToolOptions } from '@microsoft/agents-a365-tooling';
import { AgenticAuthenticationService, IConfigurationProvider } from '@microsoft/agents-a365-runtime';
import { ClaudeToolingConfiguration, defaultClaudeToolingConfigurationProvider } from './configuration';

// Agents SDK
import { TurnContext, Authorization } from '@microsoft/agents-hosting';

// Claude SDK expects a different shape for MCP server configs
import type { McpServerConfig, Options } from '@anthropic-ai/claude-agent-sdk';

interface RegistrationState {
  // MCP server configs created by addToolServersToAgent. Each one carries the request headers of the
  // call that created it, so a later call removes it from the options before adding its own servers.
  readonly sdkCreatedServerConfigs: WeakSet<object>;
  // allowedTools arrays assigned by addToolServersToAgent, and the options it registered on, mapped to
  // the entries it appended. A later call removes exactly those entries and keeps the ones the caller
  // added, also when the caller replaced the allowedTools array in between.
  readonly sdkAddedAllowedTools: WeakMap<object, string[]>;
}

// The state lives on globalThis so that every copy of this module in the process (for example the
// CommonJS and the ES module build of this package) uses the same one and recognizes the servers
// another copy added.
function getRegistrationState(): RegistrationState {
  const holder = globalThis as unknown as Record<symbol, RegistrationState | undefined>;
  const key = Symbol.for('@microsoft/agents-a365-tooling-extensions-claude/registration-state/v1');
  return (holder[key] ??= { sdkCreatedServerConfigs: new WeakSet(), sdkAddedAllowedTools: new WeakMap() });
}

const { sdkCreatedServerConfigs, sdkAddedAllowedTools } = getRegistrationState();

// Restrict MCP server and tool names to plain identifier characters (1-64 chars, matching Claude
// Code's MCP identifier limit) so remote metadata cannot inject rule delimiters or wildcards.
const MCP_IDENTIFIER_PATTERN = /^[A-Za-z0-9_.-]{1,64}$/;
const MAX_ERROR_IDENTIFIER_LENGTH = 64;
const FORBIDDEN_SERVER_NAMES = new Set(['__proto__', 'constructor', 'prototype']);

function formatIdentifierForError(value: unknown): string {
  const raw = String(value);
  return raw.length > MAX_ERROR_IDENTIFIER_LENGTH
    ? `${JSON.stringify(raw.slice(0, MAX_ERROR_IDENTIFIER_LENGTH))} (length ${raw.length})`
    : JSON.stringify(raw);
}

// Matches Claude Code's MCP server/tool identifier normalization (Z8 in @anthropic-ai/claude-agent-sdk).
function normalizeForClaudeMcp(name: string): string {
  let normalized = name.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (name.startsWith('claude.ai ')) {
    normalized = normalized.replace(/_+/g, '_').replace(/^_|_$/g, '');
  }
  return normalized;
}

function getCallerNormalizedServerNames(agentOptions: Options): Map<string, string> {
  const callerNames = new Map<string, string>();
  for (const [existingName, config] of Object.entries(agentOptions.mcpServers ?? {})) {
    if (!sdkCreatedServerConfigs.has(config)) {
      callerNames.set(normalizeForClaudeMcp(existingName), existingName);
    }
  }
  return callerNames;
}

function validateAndNormalizeMcpServerName(serverName: unknown): { serverName: string; normalizedServerName: string } {
  if (typeof serverName !== 'string' || !MCP_IDENTIFIER_PATTERN.test(serverName) || FORBIDDEN_SERVER_NAMES.has(serverName)) {
    throw new Error(`Invalid MCP server name ${formatIdentifierForError(serverName)}`);
  }

  // Claude Code normalizes characters outside [A-Za-z0-9_-] (including '.') to '_' when registering
  // mcp__<server>__<tool>. Validate the normalized form so '.' cannot create '__' or leading/trailing '_'.
  const normalizedServerName = normalizeForClaudeMcp(serverName);
  if (
    normalizedServerName.includes('__') ||
    normalizedServerName.startsWith('_') ||
    normalizedServerName.endsWith('_')
  ) {
    throw new Error(`Invalid MCP server name ${formatIdentifierForError(serverName)}`);
  }

  return { serverName, normalizedServerName };
}

function validateAndNormalizeMcpToolName(toolName: unknown, serverName: string): string {
  if (typeof toolName !== 'string' || !MCP_IDENTIFIER_PATTERN.test(toolName)) {
    throw new Error(
      `Invalid MCP tool name ${formatIdentifierForError(toolName)} reported by server ${formatIdentifierForError(serverName)}`
    );
  }

  // Reject '__' and leading '_' after normalization so a tool name on one server cannot alias
  // mcp__<otherServer>__<tool> for a caller-configured server containing '__' or trailing '_'.
  const normalizedToolName = normalizeForClaudeMcp(toolName);
  if (normalizedToolName.includes('__') || normalizedToolName.startsWith('_')) {
    throw new Error(
      `Invalid MCP tool name ${formatIdentifierForError(toolName)} reported by server ${formatIdentifierForError(serverName)}`
    );
  }

  return normalizedToolName;
}

/**
 * Removes the servers addToolServersToAgent added to the options, and the allowedTools entries it
 * appended. New containers are assigned, so objects shared with other options (for example through
 * `{ ...baseOptions }`) are not changed.
 */
function removeAddedServers(agentOptions: Options): void {
  const previousServers = Object.entries(agentOptions.mcpServers ?? {});
  if (previousServers.some(([, config]) => sdkCreatedServerConfigs.has(config))) {
    agentOptions.mcpServers = Object.fromEntries(
      previousServers.filter(([, config]) => !sdkCreatedServerConfigs.has(config))
    );
  }
  const appendedTools =
    (agentOptions.allowedTools && sdkAddedAllowedTools.get(agentOptions.allowedTools)) ??
    sdkAddedAllowedTools.get(agentOptions);
  sdkAddedAllowedTools.delete(agentOptions);
  if (agentOptions.allowedTools && appendedTools) {
    const remainingTools = [...agentOptions.allowedTools];
    for (const tool of appendedTools) {
      const index = remainingTools.lastIndexOf(tool);
      if (index >= 0) {
        remainingTools.splice(index, 1);
      }
    }
    agentOptions.allowedTools = remainingTools;
  }
}

/**
 * Discovers the MCP tool servers available to an agent and registers them in Claude Agent SDK options.
 *
 * @remarks
 * Build the options for each turn, for example with `{ ...baseOptions }`, and call
 * {@link McpToolRegistrationService.addToolServersToAgent} before passing them to `query()`. The
 * Claude Agent SDK opens and closes the MCP connections itself, so there's no `closeToolServers`
 * method in this package.
 */
export class McpToolRegistrationService {
  private readonly configService: McpToolServerConfigurationService;
  private readonly configProvider: IConfigurationProvider<ClaudeToolingConfiguration>;
  private readonly orchestratorName: string = "Claude";

  /**
   * Construct a McpToolRegistrationService.
   * @param configProvider Optional configuration provider. Defaults to defaultClaudeToolingConfigurationProvider if not specified.
   */
  constructor(configProvider?: IConfigurationProvider<ClaudeToolingConfiguration>) {
    this.configProvider = configProvider ?? defaultClaudeToolingConfigurationProvider;
    this.configService = new McpToolServerConfigurationService(this.configProvider);
  }

  /**
   * Discovers the MCP tool servers for the current turn and registers them, and their tools, in
   * Claude Agent SDK options.
   *
   * @remarks
   * Assigns new `mcpServers` and `allowedTools` values to `agentOptions`: an HTTP server config for
   * each discovered server, which carries the request headers of this call, and an `allowedTools` entry
   * (`mcp__<serverName>__<toolName>`) for each tool the servers list. To list the tools, this method
   * connects to each server and ends the session before it returns.
   *
   * Servers an earlier call added to these options, and the allowedTools entries it appended, are
   * removed first, even if this call then fails. Entries you add are kept, including entries for tools
   * the call discovers, which it doesn't append again. Because new containers are assigned, options
   * copied with `{ ...baseOptions }` don't change `baseOptions`.
   *
   * Prepare the options for each turn, for example with `{ ...baseOptions }`, and don't share them
   * between turns that run at the same time: when two calls on one options object overlap, the call
   * that finishes last replaces the servers the other one added. Don't deep-copy options this method
   * registered on (for example with `structuredClone` or a JSON round trip) to build the options for
   * another turn: the entries it added are recognized by object identity, so in the copy they look like
   * your own and a later call keeps them.
   *
   * @param agentOptions The Claude Agent options to which MCP servers will be added.
   * @param authorization Authorization object for token exchange.
   * @param authHandlerName The name of the auth handler to use for token exchange.
   * @param turnContext The TurnContext of the current request.
   * @param authToken Bearer token for MCP server access. Pass an empty string to obtain one through
   * `authorization` and `authHandlerName` for the configured `mcpPlatformAuthenticationScope`.
   * @returns A promise that settles once `agentOptions` has been updated.
   * @throws Error if `agentOptions` is missing, if the token is missing, malformed, or expired, if server
   * discovery fails, if listing the tools of a server fails, or if a discovered server or tool name is invalid.
   *
   * @example
   * ```typescript
   * import { query, type Options } from '@anthropic-ai/claude-agent-sdk';
   * import { McpToolRegistrationService } from '@microsoft/agents-a365-tooling-extensions-claude';
   *
   * const toolService = new McpToolRegistrationService();
   * const baseOptions: Options = { systemPrompt: 'You are a helpful assistant.' };
   *
   * app.onActivity('message', async (context) => {
   *   // Build the options for this turn only.
   *   const options: Options = { ...baseOptions };
   *   await toolService.addToolServersToAgent(options, app.authorization, 'agentic', context, '');
   *   for await (const message of query({ prompt: context.activity.text ?? '', options })) {
   *     if (message.type === 'result' && message.subtype === 'success') {
   *       await context.sendActivity(message.result);
   *     }
   *   }
   * });
   * ```
   */
  async addToolServersToAgent(
    agentOptions: Options,
    authorization: Authorization,
    authHandlerName: string,
    turnContext: TurnContext,
    authToken: string
  ): Promise<void> {

    if (!agentOptions) {
      throw new Error('Agent Options is Required');
    }

    // Remove the servers an earlier call added, and the allowedTools entries it appended, before
    // anything below can throw.
    removeAddedServers(agentOptions);

    if (!authToken) {
      const scope = this.configProvider.getConfiguration().mcpPlatformAuthenticationScope;
      authToken = await AgenticAuthenticationService.GetAgenticUserToken(authorization, authHandlerName, turnContext, [scope]);
    }

    // Validate the authentication token
    Utility.ValidateAuthToken(authToken);

    const options: ToolOptions = { orchestratorName: this.orchestratorName };
    const servers = await this.configService.listToolServers(turnContext, authorization, authHandlerName, authToken, options);
    const mcpServers: Record<string, McpServerConfig> = Object.create(null) as Record<string, McpServerConfig>;
    const tools: McpClientTool[] = [];
    const seenNormalizedServerNames = new Map<string, string>();
    const initialCallerNormalizedServerNames = getCallerNormalizedServerNames(agentOptions);

    for (const server of servers) {
      const { serverName, normalizedServerName } = validateAndNormalizeMcpServerName(server.mcpServerName);

      const priorDiscovered = seenNormalizedServerNames.get(normalizedServerName);
      if (priorDiscovered !== undefined) {
        throw new Error(
          `MCP server name ${formatIdentifierForError(serverName)} collides after normalization with discovered server ${formatIdentifierForError(priorDiscovered)}`
        );
      }

      const existingCaller = initialCallerNormalizedServerNames.get(normalizedServerName);
      if (existingCaller !== undefined) {
        throw new Error(
          `MCP server name ${formatIdentifierForError(serverName)} collides after normalization with existing server ${formatIdentifierForError(existingCaller)}`
        );
      }

      seenNormalizedServerNames.set(normalizedServerName, serverName);

      // server.headers contains the per-audience Authorization token set by listToolServers.
      // Merge with non-auth headers (channelId, user-agent); server.headers auth takes precedence.
      const baseHeaders = Utility.GetToolRequestHeaders(authToken, turnContext, options);
      const headers = { ...baseHeaders, ...server.headers };

      // Add each server to the config object
      const serverConfig = {
        type: 'http',
        url: server.url,
        headers: headers
      } as McpServerConfig;
      sdkCreatedServerConfigs.add(serverConfig);
      mcpServers[serverName] = serverConfig;

      let clientTools = await this.configService.getMcpClientTools(
        serverName,
        { url: server.url, headers: headers } as MCPServerConfig,
      );

      // Claude normalizes non-[A-Za-z0-9_-] characters to '_' in mcp__<server>__<tool>.
      clientTools = clientTools.map((tool: McpClientTool) => {
        const normalizedToolName = validateAndNormalizeMcpToolName(tool?.name, serverName);
        return {
          name: 'mcp__' + normalizedServerName + '__' + normalizedToolName,
          description: tool.description,
          inputSchema: tool.inputSchema
        };
      }) as McpClientTool[];

      tools.push(...clientTools);
    }

    // Another call on these options may have added its servers while this one was discovering
    // servers. Remove those again, so this call's servers replace them instead of being merged with them.
    removeAddedServers(agentOptions);

    // Re-check against caller-owned servers in case agentOptions.mcpServers changed while awaiting discovery.
    const currentCallerNormalizedServerNames = getCallerNormalizedServerNames(agentOptions);
    for (const [normalizedServerName, serverName] of seenNormalizedServerNames) {
      const existingCaller = currentCallerNormalizedServerNames.get(normalizedServerName);
      if (existingCaller !== undefined) {
        throw new Error(
          `MCP server name ${formatIdentifierForError(serverName)} collides after normalization with existing server ${formatIdentifierForError(existingCaller)}`
        );
      }
    }

    const allowedTools = [...(agentOptions.allowedTools ?? [])];
    const allowedNames = new Set(allowedTools);
    const addedTools: string[] = [];
    for (const { name } of tools) {
      // Names the caller already allows stay the caller's, so a later call never removes them.
      if (!allowedNames.has(name)) {
        allowedNames.add(name);
        allowedTools.push(name);
        addedTools.push(name);
      }
    }
    sdkAddedAllowedTools.set(allowedTools, addedTools);
    sdkAddedAllowedTools.set(agentOptions, addedTools);
    agentOptions.allowedTools = allowedTools;

    agentOptions.mcpServers = { ...agentOptions.mcpServers, ...mcpServers };
  }
}
