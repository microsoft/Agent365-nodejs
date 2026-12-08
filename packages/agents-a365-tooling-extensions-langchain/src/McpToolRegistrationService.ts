// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

// Microsoft Agent 365 SDK
import { McpToolServerConfigurationService, Utility, ToolOptions, ChatHistoryMessage } from '@microsoft/agents-a365-tooling';
import { AgenticAuthenticationService, OperationResult, OperationError, IConfigurationProvider } from '@microsoft/agents-a365-runtime';
import { LangChainToolingConfiguration, defaultLangChainToolingConfigurationProvider } from './configuration';

// Agents SDK
import { TurnContext, Authorization } from '@microsoft/agents-hosting';

// LangChain SDKs
import { createAgent, ReactAgent } from 'langchain';
import { ClientConfig, Connection, MultiServerMCPClient } from '@langchain/mcp-adapters';
import { BaseMessage } from '@langchain/core/messages';
import { BaseChatMessageHistory } from '@langchain/core/chat_history';
import { RunnableConfig } from '@langchain/core/runnables';

// UUID for generating message IDs
import { v4 as uuidv4 } from 'uuid';

// Type imports for optional peer dependency @langchain/langgraph
// These are type-only imports to support TypeScript without requiring the package at runtime
import type { CompiledStateGraph, StateSnapshot } from '@langchain/langgraph';

interface RegistrationState {
  // MCP tools created by addToolServersToAgent, and the MCP client behind each agent it returned. They
  // are built with the request headers of the call that created them, so a later call does not carry
  // them over to the agent it returns.
  readonly sdkCreatedTools: WeakSet<object>;
  readonly mcpClientByAgent: WeakMap<object, MultiServerMCPClient>;
  // Clients that are closed or being closed. getClient() connects again after close(), so a client
  // must be closed only once.
  readonly closedClients: WeakSet<object>;
  // Closes the MCP client of a call once the tools array of the agent it returned is garbage
  // collected. agent.withConfig() copies, and agents created from a copy of its options, share that
  // array, so this happens only once all of them are unreachable. The client doesn't reference the
  // array, so it doesn't keep it alive.
  readonly closeClientOfCollectedTools: FinalizationRegistry<MultiServerMCPClient>;
}

// The state lives on globalThis so that every copy of this module in the process (for example the
// CommonJS and the ES module build of this package) uses the same one and recognizes the tools and
// clients another copy added.
function getRegistrationState(): RegistrationState {
  const holder = globalThis as unknown as Record<symbol, RegistrationState | undefined>;
  const key = Symbol.for('@microsoft/agents-a365-tooling-extensions-langchain/registration-state/v1');
  return (holder[key] ??= {
    sdkCreatedTools: new WeakSet(),
    mcpClientByAgent: new WeakMap(),
    closedClients: new WeakSet(),
    closeClientOfCollectedTools: new FinalizationRegistry((client) => {
      closeMcpClient(client).catch(() => undefined);
    }),
  });
}

const { sdkCreatedTools, mcpClientByAgent, closedClients, closeClientOfCollectedTools } = getRegistrationState();

/**
 * Ends the session on each MCP server the client is connected to, then closes the client.
 * MultiServerMCPClient.close() closes the connections but leaves the sessions on the servers.
 * Does nothing for a client that is already closed.
 */
async function closeMcpClient(client: MultiServerMCPClient): Promise<void> {
  if (closedClients.has(client)) {
    return;
  }
  closedClients.add(client);
  await Promise.allSettled(
    Object.keys(client.config.mcpServers ?? {}).map(async (serverName) => {
      // The client has connected to every server or recorded why it couldn't, so getClient doesn't
      // open a connection here.
      const transport = (await client.getClient(serverName))?.transport as
        | { terminateSession?: () => Promise<void> }
        | undefined;
      await transport?.terminateSession?.();
    })
  );
  await client.close().catch(() => undefined);
}

/**
 * Discovers the MCP tool servers available to an agent and registers their tools with a LangChain agent.
 *
 * Also provides methods to send chat history to the MCP platform for
 * real-time threat protection (RTP) analysis.
 *
 * @remarks
 * For each turn, call {@link McpToolRegistrationService.addToolServersToAgent}, use the agent it returns
 * for that turn, and call {@link McpToolRegistrationService.closeToolServers} with that agent in a
 * `finally` block when the turn ends.
 */
export class McpToolRegistrationService {
  private readonly configService: McpToolServerConfigurationService;
  private readonly configProvider: IConfigurationProvider<LangChainToolingConfiguration>;
  private readonly orchestratorName: string = "LangChain";

  /**
   * Construct a McpToolRegistrationService.
   * @param configProvider Optional configuration provider. Defaults to defaultLangChainToolingConfigurationProvider if not specified.
   */
  constructor(configProvider?: IConfigurationProvider<LangChainToolingConfiguration>) {
    this.configProvider = configProvider ?? defaultLangChainToolingConfigurationProvider;
    this.configService = new McpToolServerConfigurationService(this.configProvider);
  }

  /**
   * Discovers the MCP tool servers for the current turn and returns a new LangChain agent that has
   * their tools.
   *
   * @remarks
   * Returns a new agent created from `agent.options`, whose MCP tools carry the request headers of
   * this call. The agent you pass in isn't changed. The MCP client behind the new agent's tools stays
   * connected until {@link McpToolRegistrationService.closeToolServers} is called with the returned
   * agent, so call it in a `finally` block when the turn ends.
   *
   * MCP tools an earlier call added are not copied into the returned agent; tools you add yourself
   * are. If the agent you pass in was returned by an earlier call, the MCP client of that call is
   * closed first, after its server sessions are ended, even if this call then fails. If a server fails
   * to connect, the sessions of the servers that did connect are ended and their connections closed
   * before the error is thrown.
   *
   * @param agent The LangChain agent whose options and tools the returned agent starts from.
   * @param authorization Authorization object for token exchange.
   * @param authHandlerName The name of the auth handler to use for token exchange.
   * @param turnContext The TurnContext of the current request.
   * @param authToken Bearer token for MCP server access. Pass an empty string to obtain one through
   * `authorization` and `authHandlerName` for the configured `mcpPlatformAuthenticationScope`.
   * @returns A new agent with the agent's own tools and this turn's MCP tools. Pass it to
   * `closeToolServers` when the turn ends.
   * @throws Error if `agent` is missing, if the token is missing, malformed, or expired, if server
   * discovery fails, or if an MCP server fails to connect.
   *
   * @example
   * ```typescript
   * import { createAgent } from 'langchain';
   * import { McpToolRegistrationService } from '@microsoft/agents-a365-tooling-extensions-langchain';
   *
   * const toolService = new McpToolRegistrationService();
   *
   * app.onActivity('message', async (context) => {
   *   // Build the agent for this turn only.
   *   const baseAgent = createAgent({ model: 'openai:gpt-4o-mini', tools: [] });
   *   const agent = await toolService.addToolServersToAgent(baseAgent, app.authorization, 'agentic', context, '');
   *   try {
   *     const result = await agent.invoke({
   *       messages: [{ role: 'user', content: context.activity.text ?? '' }],
   *     });
   *     await context.sendActivity(String(result.messages.at(-1)?.content ?? ''));
   *   } finally {
   *     await toolService.closeToolServers(agent);
   *   }
   * });
   * ```
   */
  async addToolServersToAgent(
    agent: ReactAgent,
    authorization: Authorization,
    authHandlerName: string,
    turnContext: TurnContext,
    authToken: string
  ): Promise<ReactAgent> {

    if (!agent) {
      throw new Error('Langchain Agent is Required');
    }

    // If an earlier call returned this agent, close that call's MCP client before anything below can
    // throw, so the earlier tools stop working even if the caller keeps using this agent.
    await this.closeToolServers(agent);

    if (!authToken) {
      const scope = this.configProvider.getConfiguration().mcpPlatformAuthenticationScope;
      authToken = await AgenticAuthenticationService.GetAgenticUserToken(authorization, authHandlerName, turnContext, [scope]);
    }

    // Validate the authentication token
    Utility.ValidateAuthToken(authToken);

    const options: ToolOptions = { orchestratorName: this.orchestratorName };
    const servers = await this.configService.listToolServers(turnContext, authorization, authHandlerName, authToken, options);
    const mcpServers: Record<string, Connection> = {};

    for (const server of servers) {
      // Merge base headers (channel, user-agent) with per-audience Authorization from server.headers
      const baseHeaders: Record<string, string> = Utility.GetToolRequestHeaders(authToken, turnContext, options);
      const headers: Record<string, string> = { ...baseHeaders, ...server.headers };

      // Create Connection instance for LangChain agents
      mcpServers[server.mcpServerName] = {
        type: 'http',
        url: server.url,
        headers: headers
      } as Connection;
    }

    const connectionErrors: unknown[] = [];
    const mcpClientConfig: ClientConfig = {
      mcpServers,
      // Record connection errors instead of stopping at the first one, so the client skips the failed
      // servers when it is closed rather than connecting to them again. The first error is thrown
      // after every server was tried.
      onConnectionError: ({ error }) => {
        connectionErrors.push(error);
      },
    };
    const multiServerMcpClient = new MultiServerMCPClient(mcpClientConfig);
    try {
      const mcpTools = await multiServerMcpClient.getTools();
      if (connectionErrors.length > 0) {
        throw connectionErrors[0];
      }
      mcpTools.forEach((tool) => sdkCreatedTools.add(tool));

      // Merge the agent's own tools with this call's MCP tools. MCP tools added by an earlier call are
      // dropped, so the returned agent only has the current call's MCP tools.
      const existingTools = (agent.options.tools ?? []).filter((tool) => !sdkCreatedTools.has(tool as object));
      const allTools = [...existingTools, ...mcpTools];

      // Create the agent with existing options and combined tools
      const agentWithTools = createAgent({
        ...agent.options,
        tools: allTools,
      });
      mcpClientByAgent.set(agentWithTools, multiServerMcpClient);
      // Follow the tools array rather than the agent: agentWithTools.withConfig() returns a new agent
      // that shares it (and the MCP tools) without referencing agentWithTools.
      closeClientOfCollectedTools.register(
        agentWithTools.options.tools ?? agentWithTools,
        multiServerMcpClient,
        multiServerMcpClient
      );
      return agentWithTools;
    } catch (error) {
      // Nothing can reach this client once this call fails, so close it here.
      await closeMcpClient(multiServerMcpClient);
      throw error;
    }
  }

  /**
   * Closes the MCP client behind an agent that {@link McpToolRegistrationService.addToolServersToAgent}
   * returned, after ending the session on each of its MCP servers.
   *
   * @remarks
   * Call it when the turn that used the agent ends, for example in a `finally` block. The agent's MCP
   * tools, and those of its `withConfig()` copies, stop working once it returns.
   *
   * Does nothing if the agent wasn't returned by addToolServersToAgent (for example a `withConfig()`
   * copy of it) or its client is already closed. If this isn't called, the client is closed once the
   * returned agent and every agent sharing its tools array have been garbage collected: its
   * `withConfig()` copies, and agents created from a copy of its options. When that happens depends on
   * the garbage collector, so don't rely on it. Don't copy its MCP tools into an array of your own: the
   * client would be closed once the agent's array is collected, even while your array still holds them.
   *
   * @param agent An agent returned by addToolServersToAgent.
   * @returns A promise that settles once the server sessions are ended and the client is closed.
   * Errors from ending a session or closing the client are ignored.
   *
   * @example
   * ```typescript
   * const agent = await toolService.addToolServersToAgent(baseAgent, app.authorization, 'agentic', context, '');
   * try {
   *   await agent.invoke({ messages: [{ role: 'user', content: 'Hello' }] });
   * } finally {
   *   await toolService.closeToolServers(agent);
   * }
   * ```
   */
  async closeToolServers(agent: ReactAgent): Promise<void> {
    const client = mcpClientByAgent.get(agent);
    if (!client) {
      return;
    }
    mcpClientByAgent.delete(agent);
    closeClientOfCollectedTools.unregister(client);
    await closeMcpClient(client);
  }

  // ============================================================================
  // Send Chat History API Methods
  // ============================================================================

  /**
   * Sends chat history from a LangGraph CompiledStateGraph to the MCP platform.
   *
   * This is the highest-level and easiest-to-use API. It retrieves the current state
   * from the graph, extracts messages, converts them to ChatHistoryMessage format,
   * and sends them to the MCP platform for real-time threat protection.
   *
   * @param turnContext - The turn context containing conversation information.
   * @param graph - The LangGraph CompiledStateGraph instance. The graph state must contain a 'messages' array.
   * @param config - The RunnableConfig containing thread_id and other configuration.
   * @param limit - Optional limit on the number of messages to send.
   * @param toolOptions - Optional tool options for customization.
   * @returns A Promise resolving to an OperationResult indicating success or failure.
   * @throws Error if turnContext is null/undefined.
   * @throws Error if graph is null/undefined.
   * @throws Error if config is null/undefined.
   *
   * @example
   * ```typescript
   * const config = { configurable: { thread_id: '1' } };
   * const result = await service.sendChatHistoryAsync(turnContext, graph, config);
   * if (result.succeeded) {
   *   console.log('Chat history sent successfully');
   * }
   * ```
   */
  async sendChatHistoryAsync(
    turnContext: TurnContext,
    graph: CompiledStateGraph<unknown, unknown, string>,
    config: RunnableConfig,
    limit?: number,
    toolOptions?: ToolOptions
  ): Promise<OperationResult> {
    // Validate inputs
    if (!turnContext) {
      throw new Error('turnContext is required');
    }
    if (!graph) {
      throw new Error('graph is required');
    }
    if (!config) {
      throw new Error('config is required');
    }

    // Get state from graph - wrap in try-catch as this is an external call
    let stateSnapshot: StateSnapshot;
    try {
      stateSnapshot = await graph.getState(config);
    } catch (err) {
      return OperationResult.failed(new OperationError(err as Error));
    }

    // Delegate to state-based method
    return this.sendChatHistoryFromStateAsync(turnContext, stateSnapshot, limit, toolOptions);
  }

  /**
   * Extracts messages from a LangGraph StateSnapshot and sends them to the MCP platform.
   *
   * Use this API when you already have a StateSnapshot (e.g., from a previous
   * `graph.getState()` call) and want to avoid fetching state again.
   *
   * @param turnContext - The turn context containing conversation information.
   * @param stateSnapshot - The LangGraph StateSnapshot containing message state.
   * @param limit - Optional limit on the number of messages to send.
   * @param toolOptions - Optional tool options for customization.
   * @returns A Promise resolving to an OperationResult indicating success or failure.
   * @throws Error if turnContext is null/undefined.
   * @throws Error if stateSnapshot is null/undefined.
   * @throws Error if stateSnapshot does not contain a messages array.
   *
   * @example
   * ```typescript
   * const config = { configurable: { thread_id: '1' } };
   * const stateSnapshot = await graph.getState(config);
   * const result = await service.sendChatHistoryFromStateAsync(turnContext, stateSnapshot);
   * ```
   */
  async sendChatHistoryFromStateAsync(
    turnContext: TurnContext,
    stateSnapshot: StateSnapshot,
    limit?: number,
    toolOptions?: ToolOptions
  ): Promise<OperationResult> {
    if (!turnContext) {
      throw new Error('turnContext is required');
    }
    if (!stateSnapshot) {
      throw new Error('stateSnapshot is required');
    }

    const values = stateSnapshot.values as { messages?: BaseMessage[] } | undefined;
    const messages = values?.messages;
    if (!messages || !Array.isArray(messages)) {
      throw new Error('stateSnapshot must contain messages array in values');
    }

    return this.sendChatHistoryFromMessagesAsync(turnContext, messages, limit, toolOptions);
  }

  /**
   * Retrieves messages from a BaseChatMessageHistory instance and sends them to the MCP platform.
   *
   * Use this API when working with LangChain's memory abstractions (e.g., InMemoryChatMessageHistory,
   * RedisChatMessageHistory, etc.).
   *
   * @param turnContext - The turn context containing conversation information.
   * @param chatHistory - The BaseChatMessageHistory instance to retrieve messages from.
   * @param limit - Optional limit on the number of messages to send.
   * @param toolOptions - Optional tool options for customization.
   * @returns A Promise resolving to an OperationResult indicating success or failure.
   * @throws Error if turnContext is null/undefined.
   * @throws Error if chatHistory is null/undefined.
   *
   * @example
   * ```typescript
   * const chatHistory = new InMemoryChatMessageHistory();
   * // ... add messages to history ...
   * const result = await service.sendChatHistoryFromChatHistoryAsync(turnContext, chatHistory);
   * ```
   */
  async sendChatHistoryFromChatHistoryAsync(
    turnContext: TurnContext,
    chatHistory: BaseChatMessageHistory,
    limit?: number,
    toolOptions?: ToolOptions
  ): Promise<OperationResult> {
    if (!turnContext) {
      throw new Error('turnContext is required');
    }
    if (!chatHistory) {
      throw new Error('chatHistory is required');
    }

    // Retrieve messages from the chat history - wrap in try-catch as this is an external call
    let messages: BaseMessage[];
    try {
      messages = await chatHistory.getMessages();
    } catch (err) {
      return OperationResult.failed(new OperationError(err as Error));
    }

    // Delegate to messages-based method
    return this.sendChatHistoryFromMessagesAsync(turnContext, messages, limit, toolOptions);
  }

  /**
   * Sends an array of LangChain messages to the MCP platform for real-time threat protection.
   *
   * This is the lowest-level API that accepts raw BaseMessage arrays. Use this when you
   * have already extracted messages or have a custom message source not covered by the
   * higher-level APIs.
   *
   * This method converts the provided BaseMessage array to ChatHistoryMessage format
   * and sends them to the MCP platform. Empty arrays are sent as-is to register the
   * user message with the platform.
   *
   * @param turnContext - The turn context containing conversation information.
   * @param messages - Array of LangChain BaseMessage objects to send.
   * @param limit - Optional limit on the number of messages to send.
   * @param toolOptions - Optional tool options for customization.
   * @returns A Promise resolving to an OperationResult indicating success or failure.
   * @throws Error if turnContext is null/undefined.
   * @throws Error if messages is null/undefined.
   * @throws Error if required turn context properties are missing.
   *
   * @example
   * ```typescript
   * const messages = await messageHistory.getMessages();
   * const result = await service.sendChatHistoryFromMessagesAsync(turnContext, messages, 50);
   * if (result.succeeded) {
   *   console.log('Chat history sent successfully');
   * } else {
   *   console.error('Failed to send chat history:', result.errors);
   * }
   * ```
   */
  async sendChatHistoryFromMessagesAsync(
    turnContext: TurnContext,
    messages: BaseMessage[],
    limit?: number,
    toolOptions?: ToolOptions
  ): Promise<OperationResult> {
    // Validate inputs
    if (!turnContext) {
      throw new Error('turnContext is required');
    }
    if (!messages) {
      throw new Error('messages is required');
    }

    // Apply limit if specified
    const messagesToProcess = limit !== undefined && limit >= 0 ? messages.slice(0, limit) : messages;

    // Set default options, preserving any additional properties from toolOptions
    const effectiveOptions: ToolOptions = {
      orchestratorName: this.orchestratorName,
      ...toolOptions
    };

    // Convert messages (may result in empty array - that's OK)
    // convertToChatHistoryMessages handles errors internally and never throws
    const chatHistoryMessages = this.convertToChatHistoryMessages(messagesToProcess);

    // IMPORTANT: Always send to API, even if empty array
    // Empty array is required to register the user message with RTP
    return this.configService.sendChatHistory(
      turnContext,
      chatHistoryMessages,
      effectiveOptions
    );
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Converts an array of BaseMessage to ChatHistoryMessage format.
   * Messages that fail conversion are silently skipped.
   *
   * @param messages - Array of LangChain BaseMessage objects to convert.
   * @returns Array of ChatHistoryMessage objects.
   */
  private convertToChatHistoryMessages(messages: BaseMessage[]): ChatHistoryMessage[] {
    return messages
      .map(msg => this.convertSingleMessage(msg))
      .filter((msg): msg is ChatHistoryMessage => msg !== null);
  }

  /**
   * Converts a single BaseMessage to ChatHistoryMessage format.
   *
   * @param message - The LangChain BaseMessage to convert.
   * @returns ChatHistoryMessage or null if conversion fails.
   */
  private convertSingleMessage(message: BaseMessage): ChatHistoryMessage | null {
    try {
      const content = this.extractContent(message);
      if (!content || content.trim().length === 0) {
        return null;
      }

      return {
        id: message.id ?? uuidv4(),
        role: this.mapRole(message),
        content: content,
        timestamp: new Date()
      };
    } catch {
      return null;
    }
  }

  /**
   * Maps a LangChain message type to a standard role string.
   *
   * @param message - The LangChain BaseMessage to map.
   * @returns The mapped role string.
   */
  private mapRole(message: BaseMessage): string {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- LangChain API deprecation, not our code
    const type = message.getType();

    switch (type) {
      case 'human':
        return 'user';
      case 'ai':
        return 'assistant';
      case 'system':
        return 'system';
      case 'tool':
        return 'tool';
      case 'function':
        return 'function';
      case 'chat':
        // ChatMessage has a role property
        return (message as unknown as { role?: string }).role ?? 'user';
      default:
        return 'user';
    }
  }

  /**
   * Extracts text content from a LangChain message.
   * Handles both string content and ContentPart arrays.
   *
   * @param message - The LangChain BaseMessage to extract content from.
   * @returns The extracted text content as a string.
   */
  private extractContent(message: BaseMessage): string {
    // Try the text accessor first (handles ContentPart arrays)
    try {
      const text = message.text;
      if (text && text.trim().length > 0) {
        return text;
      }
    } catch {
      // text accessor might throw for non-text content
    }

    // Fallback to content property
    if (typeof message.content === 'string') {
      return message.content;
    }

    // Handle ContentPart array
    if (Array.isArray(message.content)) {
      const textParts = message.content
        .filter((part): part is { type: string; text: string } =>
          typeof part === 'object' && part !== null && 'text' in part
        )
        .map(part => part.text)
        .filter(text => text && text.length > 0);

      if (textParts.length > 0) {
        return textParts.join(' ');
      }
    }

    return '';
  }
}
