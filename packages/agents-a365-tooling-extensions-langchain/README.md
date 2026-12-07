# @microsoft/agents-a365-tooling-extensions-langchain

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-tooling-extensions-langchain?label=npm&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-langchain)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-tooling-extensions-langchain?label=Downloads&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-langchain)

LangChain integration for the Microsoft Agent 365 Tooling SDK. This package enables seamless integration of MCP (Model Context Protocol) tool servers with LangChain agents, providing automatic tool discovery and registration as DynamicStructuredTool instances.

## Requirements

- Node.js 22.12.0 or later.
- `@langchain/langgraph` (optional peer dependency) if you send chat history from a LangGraph graph with `sendChatHistoryAsync`.

## Installation

```bash
npm install @microsoft/agents-a365-tooling-extensions-langchain
```

## Usage

Build the agent for each turn, call `addToolServersToAgent`, use the agent it **returns**, and call `closeToolServers(agent)` with that agent in a `finally` block when the turn ends:

```typescript
import { createAgent } from 'langchain';
import { McpToolRegistrationService } from '@microsoft/agents-a365-tooling-extensions-langchain';

const toolService = new McpToolRegistrationService();

app.onActivity('message', async (context) => {
  // Build the agent for this turn only.
  const baseAgent = createAgent({ model: 'openai:gpt-4o-mini', tools: [] });
  const agent = await toolService.addToolServersToAgent(baseAgent, app.authorization, 'agentic', context, '');
  try {
    const result = await agent.invoke({
      messages: [{ role: 'user', content: context.activity.text ?? '' }],
    });
    await context.sendActivity(String(result.messages.at(-1)?.content ?? ''));
  } finally {
    await toolService.closeToolServers(agent);
  }
});
```

The example type-checks with CommonJS or bundler module resolution. If TypeScript in a native Node.js ESM project reports incompatible `ReactAgent` private members, replace the `createAgent` import with `import langchain = require('langchain');` and call `langchain.createAgent(...)`. This selects the same LangChain entry point as the adapter's declarations.

- `addToolServersToAgent` returns a new agent; the agent you pass in isn't changed.
- Pass an empty string as the last argument to obtain the MCP token through `app.authorization` and the auth handler (`'agentic'` here), or pass a token you already have.
- Don't copy the returned agent's MCP tools into an array of your own.

For detailed usage examples and implementation guidance, see the [Microsoft Agent 365 Tooling Documentation](https://learn.microsoft.com/microsoft-agent-365/developer/tooling?tabs=nodejs).

## Changes in version 3

- **New: `closeToolServers(agent)`** ends the session on each MCP server and closes the `MultiServerMCPClient` behind an agent that `addToolServersToAgent` returned. If you don't call it, the client is closed only after the agent and its `agent.withConfig()` copies are garbage collected.
- **Changed: `addToolServersToAgent`** no longer copies MCP tools an earlier call added into the returned agent. If you pass in an agent an earlier call returned, that call's MCP client is closed first. If a server fails to connect, the servers that did connect are closed before the error is thrown.

See the [CHANGELOG](https://github.com/microsoft/Agent365-nodejs/blob/main/CHANGELOG.md) for details.

## Support

For help, see [SUPPORT.md](https://github.com/microsoft/Agent365-nodejs/blob/main/SUPPORT.md):

- File bugs and feature requests in [GitHub Issues](https://github.com/microsoft/Agent365-nodejs/issues).
- For how-to guidance, see the [Microsoft Agent 365 developer documentation](https://learn.microsoft.com/microsoft-agent-365/developer/).
- Report security issues as described in [SECURITY.md](https://github.com/microsoft/Agent365-nodejs/blob/main/SECURITY.md), not in GitHub Issues.
- For release notes, see the [CHANGELOG](https://github.com/microsoft/Agent365-nodejs/blob/main/CHANGELOG.md).

## Trademarks

*Microsoft, Windows, Microsoft Azure and/or other Microsoft products and services referenced in the documentation may be either trademarks or registered trademarks of Microsoft in the United States and/or other countries. The licenses for this project do not grant you rights to use any Microsoft names, logos, or trademarks. Microsoft's general trademark guidelines can be found at http://go.microsoft.com/fwlink/?LinkID=254653.*

## License

Copyright (c) Microsoft Corporation. All rights reserved.

Licensed under the MIT License - see the [LICENSE](https://github.com/microsoft/Agent365-nodejs/blob/main/LICENSE.md) file for details.
