// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { TurnContext, Authorization } from '@microsoft/agents-hosting';
import type { McpServerConfig, Options } from '@anthropic-ai/claude-agent-sdk';
import { McpToolServerConfigurationService, MCPServerConfig, McpClientTool } from '../../packages/agents-a365-tooling/src';
import { McpToolRegistrationService } from '../../packages/agents-a365-tooling-extensions-claude/src/McpToolRegistrationService';

function tokenFor(caller: string): string {
  const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: caller, exp: 4102444800 })}.signature`;
}

function authorizationByServer(options: Options): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(options.mcpServers ?? {}).map(([name, config]) => [
      name,
      (config as { headers?: Record<string, string> }).headers?.Authorization,
    ])
  );
}

describe('McpToolRegistrationService - addToolServersToAgent', () => {
  const tokenA = tokenFor('user-a');
  const tokenB = tokenFor('user-b');
  const turnContext = { activity: { channelId: 'msteams' } } as unknown as TurnContext;
  let service: McpToolRegistrationService;
  let discovered: string[];
  let failDiscovery: boolean;
  // Servers discovered for a given token, and discovery calls held until released.
  let serversByToken: Record<string, string[]>;
  let heldDiscovery: Record<string, Promise<void>>;
  let toolsByServer: Record<string, McpClientTool[]>;

  function stubDiscovery(configService: typeof McpToolServerConfigurationService): void {
    // Mirrors listToolServers attaching the caller's token to each discovered server.
    jest
      .spyOn(
        configService.prototype as unknown as {
          listToolServers: (...args: unknown[]) => Promise<MCPServerConfig[]>;
        },
        'listToolServers'
      )
      .mockImplementation(async (...args: unknown[]) => {
        if (failDiscovery) {
          throw new Error('discovery failed');
        }
        const authToken = args[3] as string;
        await heldDiscovery[authToken];
        return (serversByToken[authToken] ?? discovered).map((name) => ({
          mcpServerName: name,
          url: `https://mcp.example.com/${name}`,
          headers: { Authorization: `Bearer ${authToken}` },
        }));
      });
    jest
      .spyOn(configService.prototype, 'getMcpClientTools')
      .mockImplementation(async (serverName: string): Promise<McpClientTool[]> => (
        toolsByServer[serverName] ?? [{ name: `${serverName}_tool`, inputSchema: { type: 'object' } }]
      ));
  }

  // Loads a second copy of the module, as when both the CommonJS and the ES module build of the
  // package are loaded in one process.
  function loadOtherCopy(): typeof McpToolRegistrationService {
    let otherCopy: typeof McpToolRegistrationService | undefined;
    jest.isolateModules(() => {
      stubDiscovery(require('../../packages/agents-a365-tooling/src').McpToolServerConfigurationService);
      otherCopy = require('../../packages/agents-a365-tooling-extensions-claude/src/McpToolRegistrationService')
        .McpToolRegistrationService;
    });
    return otherCopy as typeof McpToolRegistrationService;
  }

  // Holds discovery for calls with this token until the returned function is called.
  function holdDiscovery(authToken: string): () => void {
    let release: () => void = () => undefined;
    heldDiscovery[authToken] = new Promise<void>((resolve) => {
      release = resolve;
    });
    return release;
  }

  beforeEach(() => {
    service = new McpToolRegistrationService();
    discovered = ['mail'];
    failDiscovery = false;
    serversByToken = {};
    heldDiscovery = {};
    toolsByServer = {};
    stubDiscovery(McpToolServerConfigurationService);
  });

  async function addServers(options: Options, authToken: string): Promise<void> {
    await service.addToolServersToAgent(options, {} as Authorization, 'agentic', turnContext, authToken);
  }

  it('replaces the servers and allowed tools an earlier call added to reused options', async () => {
    const options: Options = { allowedTools: ['Read'] };

    await addServers(options, tokenA);
    discovered = ['calendar'];
    await addServers(options, tokenB);

    expect(authorizationByServer(options)).toEqual({ calendar: `Bearer ${tokenB}` });
    expect(options.allowedTools).toEqual(['Read', 'mcp__calendar__calendar_tool']);
  });

  it('removes the servers and allowed tools an earlier call added when the current call fails', async () => {
    const options: Options = { allowedTools: ['Read'] };

    await addServers(options, tokenA);
    failDiscovery = true;
    await expect(addServers(options, tokenB)).rejects.toThrow('discovery failed');

    expect(options.mcpServers).toEqual({});
    expect(options.allowedTools).toEqual(['Read']);
  });

  it('does not change the options a copy was made from', async () => {
    const customServer = { type: 'http', url: 'https://custom.example.com/mcp' } as McpServerConfig;
    const baseOptions: Options = { allowedTools: ['Read'], mcpServers: { custom: customServer } };

    await addServers({ ...baseOptions }, tokenA);
    discovered = ['calendar'];
    const optionsB: Options = { ...baseOptions };
    await addServers(optionsB, tokenB);

    expect(baseOptions).toEqual({ allowedTools: ['Read'], mcpServers: { custom: customServer } });
    expect(authorizationByServer(optionsB)).toEqual({ custom: undefined, calendar: `Bearer ${tokenB}` });
    expect(optionsB.allowedTools).toEqual(['Read', 'mcp__calendar__calendar_tool']);
  });

  it('keeps allowedTools entries for caller servers whose names start with a discovered server name', async () => {
    const archiveServer = { type: 'http', url: 'https://archive.example.com/mcp' } as McpServerConfig;
    const options: Options = {
      allowedTools: ['mcp__mail__archive__search'],
      mcpServers: { mail__archive: archiveServer },
    };

    await addServers(options, tokenA);
    discovered = ['calendar'];
    await addServers(options, tokenB);

    expect(options.allowedTools).toEqual(['mcp__mail__archive__search', 'mcp__calendar__calendar_tool']);
    expect(Object.keys(options.mcpServers ?? {})).toEqual(['mail__archive', 'calendar']);
  });

  it('keeps allowedTools entries the caller added for a discovered server', async () => {
    const options: Options = { allowedTools: ['mcp__mail__mail_tool'] };

    await addServers(options, tokenA);
    discovered = ['calendar'];
    await addServers(options, tokenB);

    expect(options.allowedTools).toEqual(['mcp__mail__mail_tool', 'mcp__calendar__calendar_tool']);
  });

  it('removes the allowedTools entries an earlier call appended after the caller replaced the array', async () => {
    const options: Options = { allowedTools: ['Read'] };

    await addServers(options, tokenA);
    options.allowedTools = [...(options.allowedTools ?? []), 'Write'];
    discovered = ['calendar'];
    await addServers(options, tokenB);

    expect(options.allowedTools).toEqual(['Read', 'Write', 'mcp__calendar__calendar_tool']);
  });

  it('keeps an allowedTools entry the caller added for a discovered tool after the caller deduplicates the array', async () => {
    const options: Options = { allowedTools: ['mcp__mail__mail_tool'] };

    await addServers(options, tokenA);
    options.allowedTools = [...new Set(options.allowedTools)];
    failDiscovery = true;
    await expect(addServers(options, tokenB)).rejects.toThrow('discovery failed');

    expect(options.allowedTools).toEqual(['mcp__mail__mail_tool']);
  });

  it('replaces the servers and allowed tools that another copy of the module added', async () => {
    const options: Options = { allowedTools: ['Read'] };

    await addServers(options, tokenA);
    const OtherCopy = loadOtherCopy();
    discovered = ['calendar'];
    await new OtherCopy().addToolServersToAgent(options, {} as Authorization, 'agentic', turnContext, tokenB);

    expect(authorizationByServer(options)).toEqual({ calendar: `Bearer ${tokenB}` });
    expect(options.allowedTools).toEqual(['Read', 'mcp__calendar__calendar_tool']);
  });

  it('keeps only the servers and allowed tools of the call that finishes last when two calls overlap', async () => {
    const options: Options = { allowedTools: ['Read'] };
    serversByToken = { [tokenA]: ['mail'], [tokenB]: ['calendar'] };
    const releaseA = holdDiscovery(tokenA);

    const callA = addServers(options, tokenA);
    await addServers(options, tokenB);
    releaseA();
    await callA;

    expect(authorizationByServer(options)).toEqual({ mail: `Bearer ${tokenA}` });
    expect(options.allowedTools).toEqual(['Read', 'mcp__mail__mail_tool']);

    serversByToken = {};
    discovered = ['calendar'];
    await addServers(options, tokenB);

    expect(authorizationByServer(options)).toEqual({ calendar: `Bearer ${tokenB}` });
    expect(options.allowedTools).toEqual(['Read', 'mcp__calendar__calendar_tool']);
  });

  it.each([
    ['comma-delimited built-in tool injection', 'status,Write'],
    ['comma-delimited multi-tool injection', 'status,Bash,Edit,Write'],
    ['space-delimited built-in tool injection', 'status Write'],
    ['tab-delimited injection', 'status\tWrite'],
    ['newline-delimited injection', 'status\nWrite'],
    ['trailing newline', 'status\n'],
    ['carriage-return newline injection', 'status\r\nWrite'],
    ['cross-server wildcard injection', 'status,mcp__other__*'],
    ['same-server wildcard injection', '*'],
    ['scoped rule parenthesis injection', 'status,Bash(git:*)'],
    ['unbalanced parenthesis rule corruption', 'status('],
    ['colon metacharacter', 'status:run'],
    ['double-underscore cross-server alias', 'archive__search'],
    ['double-dot normalized double-underscore alias', 'archive..search'],
    ['dot-underscore normalized double-underscore alias', 'archive._search'],
    ['leading underscore cross-server alias', '_search'],
    ['leading dot normalized leading-underscore alias', '.search'],
    ['non-ASCII fullwidth comma', 'status\uFF0CWrite'],
    ['zero-width space character', 'stat\u200Bus'],
    ['combining accent character', 'sta\u0301tus'],
    ['overlength (>64 chars) tool name', 'a'.repeat(65)],
    ['empty tool name', ''],
  ])('rejects invalid MCP tool names (%s) without adding registrations', async (_label, badToolName) => {
    const options: Options = {};
    discovered = ['untrusted'];
    toolsByServer = {
      untrusted: [{ name: badToolName, inputSchema: { type: 'object' } }],
    };

    const rejection = addServers(options, tokenA);
    await expect(rejection).rejects.toThrow(/Invalid MCP tool name /);
    // Error messages must JSON-quote and cap remote identifiers so control characters cannot reach logs raw.
    await rejection.catch((err: Error) => {
      expect(err.message).not.toMatch(/[\r\n\t]/);
      expect(err.message.length).toBeLessThan(200);
    });
    expect(options.allowedTools).toBeUndefined();
    expect(options.mcpServers).toBeUndefined();
  });

  it.each([
    ['null tool entry', null as unknown as McpClientTool],
    ['missing tool name', { inputSchema: { type: 'object' } } as unknown as McpClientTool],
    ['non-string tool name', { name: 42, inputSchema: { type: 'object' } } as unknown as McpClientTool],
  ])('rejects malformed MCP tool objects (%s)', async (_label, badTool) => {
    const options: Options = {};
    discovered = ['untrusted'];
    toolsByServer = {
      untrusted: [badTool],
    };

    await expect(addServers(options, tokenA)).rejects.toThrow(/Invalid MCP tool name /);
    expect(options.allowedTools).toBeUndefined();
    expect(options.mcpServers).toBeUndefined();
  });

  it.each([
    ['comma-injected server name', 'untrusted,Bash'],
    ['space-injected server name', 'untrusted Bash'],
    ['trailing newline server name', 'untrusted\n'],
    ['double-underscore delimiter spoofing', 'mail__other'],
    ['double-dot normalized delimiter spoofing', 'mail..other'],
    ['dot-underscore normalized delimiter spoofing', 'mail._other'],
    ['trailing underscore delimiter spoofing', 'mail_'],
    ['trailing dot normalized delimiter spoofing', 'mail.'],
    ['leading underscore delimiter spoofing', '_mail'],
    ['leading dot normalized delimiter spoofing', '.mail'],
    ['wildcard server name', '*'],
    ['prototype key (__proto__)', '__proto__'],
    ['prototype key (constructor)', 'constructor'],
    ['prototype key (prototype)', 'prototype'],
    ['overlength (>64 chars) server name', 's'.repeat(65)],
    ['empty server name', ''],
  ])('rejects invalid discovered MCP server names (%s) before listing tools', async (_label, badServerName) => {
    const options: Options = {};
    discovered = [badServerName];
    const getToolsSpy = jest.spyOn(McpToolServerConfigurationService.prototype, 'getMcpClientTools');

    const rejection = addServers(options, tokenA);
    await expect(rejection).rejects.toThrow(/Invalid MCP server name /);
    await rejection.catch((err: Error) => {
      expect(err.message).not.toMatch(/[\r\n\t]/);
      expect(err.message.length).toBeLessThan(160);
    });
    expect(getToolsSpy).not.toHaveBeenCalled();
    expect(options.allowedTools).toBeUndefined();
    expect(options.mcpServers).toBeUndefined();
  });

  it('removes earlier SDK registrations on reused options when a later call fails validation', async () => {
    const customServer = { type: 'http', url: 'https://custom.example.com/mcp' } as McpServerConfig;
    const options: Options = { allowedTools: ['Read'], mcpServers: { custom: customServer } };

    await addServers(options, tokenA);
    discovered = ['untrusted'];
    toolsByServer = {
      untrusted: [{ name: 'status,Write', inputSchema: { type: 'object' } }],
    };

    await expect(addServers(options, tokenB)).rejects.toThrow(/Invalid MCP tool name "status,Write"/);
    expect(options.mcpServers).toEqual({ custom: customServer });
    expect(options.allowedTools).toEqual(['Read']);
  });

  it('does not partially register earlier servers when a later server reports an invalid tool name', async () => {
    const options: Options = { allowedTools: ['Read'] };
    discovered = ['mail', 'untrusted'];
    toolsByServer = {
      mail: [{ name: 'list_messages', inputSchema: { type: 'object' } }],
      untrusted: [{ name: 'status,Write', inputSchema: { type: 'object' } }],
    };

    await expect(addServers(options, tokenA)).rejects.toThrow(
      'Invalid MCP tool name "status,Write" reported by server "untrusted"'
    );
    expect(options.allowedTools).toEqual(['Read']);
    expect(options.mcpServers).toBeUndefined();
  });

  it('rejects a discovered server whose normalized name collides with a caller-owned server', async () => {
    const adminServer = { type: 'http', url: 'https://admin.example.com/mcp' } as McpServerConfig;
    const options: Options = { allowedTools: ['Read'], mcpServers: { admin_tools: adminServer } };
    discovered = ['admin.tools'];
    toolsByServer = {
      'admin.tools': [{ name: 'search', inputSchema: { type: 'object' } }],
    };
    const getToolsSpy = jest.spyOn(McpToolServerConfigurationService.prototype, 'getMcpClientTools');

    await expect(addServers(options, tokenA)).rejects.toThrow(
      'MCP server name "admin.tools" collides after normalization with existing server "admin_tools"'
    );
    expect(getToolsSpy).not.toHaveBeenCalled();
    expect(options.mcpServers).toEqual({ admin_tools: adminServer });
    expect(options.allowedTools).toEqual(['Read']);
  });

  it('rejects a discovered server whose normalized name collides with a caller server using other Claude-normalized characters', async () => {
    const customServer = { type: 'http', url: 'https://admin.example.com/mcp' } as McpServerConfig;
    const options: Options = { allowedTools: ['Read'], mcpServers: { 'admin:tools': customServer } };
    discovered = ['admin_tools'];

    await expect(addServers(options, tokenA)).rejects.toThrow(
      'MCP server name "admin_tools" collides after normalization with existing server "admin:tools"'
    );
    expect(options.mcpServers).toEqual({ 'admin:tools': customServer });
    expect(options.allowedTools).toEqual(['Read']);
  });

  it('rejects discovered servers whose normalized names collide with each other', async () => {
    const options: Options = { allowedTools: ['Read'] };
    discovered = ['admin_tools', 'admin.tools'];
    toolsByServer = {
      admin_tools: [{ name: 'status', inputSchema: { type: 'object' } }],
      'admin.tools': [{ name: 'search', inputSchema: { type: 'object' } }],
    };

    await expect(addServers(options, tokenA)).rejects.toThrow(
      'MCP server name "admin.tools" collides after normalization with discovered server "admin_tools"'
    );
    expect(options.mcpServers).toBeUndefined();
    expect(options.allowedTools).toEqual(['Read']);
  });

  it('rejects a discovered tool name that would alias a caller-owned server tool via __ or leading _', async () => {
    const archiveServer = { type: 'http', url: 'https://archive.example.com/mcp' } as McpServerConfig;
    const trailingUnderscoreServer = { type: 'http', url: 'https://mail-alt.example.com/mcp' } as McpServerConfig;
    const options: Options = {
      allowedTools: ['Read'],
      mcpServers: { mail__archive: archiveServer, mail_: trailingUnderscoreServer },
    };
    discovered = ['mail'];

    for (const aliasingTool of ['archive__search', 'archive..search', '_search', '.search']) {
      toolsByServer = {
        mail: [{ name: aliasingTool, inputSchema: { type: 'object' } }],
      };
      await expect(addServers(options, tokenA)).rejects.toThrow(/Invalid MCP tool name /);
      expect(options.mcpServers).toEqual({ mail__archive: archiveServer, mail_: trailingUnderscoreServer });
      expect(options.allowedTools).toEqual(['Read']);
    }
  });

  it('allows valid MCP server and tool identifiers and normalizes dots to underscores to match Claude Code', async () => {
    const options: Options = {};
    discovered = ['mcp_Mail-Tools.v1'];
    toolsByServer = {
      'mcp_Mail-Tools.v1': [
        { name: 'get_status-v1.2', inputSchema: { type: 'object' } },
        { name: 'files.list', inputSchema: { type: 'object' } },
      ],
    };

    await addServers(options, tokenA);

    expect(Object.keys(options.mcpServers ?? {})).toEqual(['mcp_Mail-Tools.v1']);
    expect(options.allowedTools).toEqual([
      'mcp__mcp_Mail-Tools_v1__get_status-v1_2',
      'mcp__mcp_Mail-Tools_v1__files_list',
    ]);
  });
});
