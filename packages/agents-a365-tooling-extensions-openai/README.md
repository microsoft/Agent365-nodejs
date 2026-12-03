# @microsoft/agents-a365-tooling-extensions-openai

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-tooling-extensions-openai?label=npm&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-openai)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-tooling-extensions-openai?label=Downloads&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-openai)

OpenAI Agents SDK integration for the Microsoft Agent 365 Tooling SDK. This package enables seamless integration of MCP (Model Context Protocol) tool servers with OpenAI Agents, providing automatic tool discovery and registration.

## Requirements

- Node.js 22.0.0 or later. The package's `engines` field still says `>=18.0.0`, but `@microsoft/agents-hosting` 1.10 and later, which it installs by default, requires Node.js 22.0.0 or later.
- The [OpenAI Agents SDK](https://www.npmjs.com/package/@openai/agents) (`@openai/agents`), which this package depends on.

## Installation

```bash
npm install @microsoft/agents-a365-tooling-extensions-openai
```

## Usage

Build the agent for each turn, call `addToolServersToAgent`, connect the servers it adds, and call `closeToolServers(agent)` in a `finally` block when the turn ends:

```typescript
import { Agent, run } from '@openai/agents';
import { McpToolRegistrationService } from '@microsoft/agents-a365-tooling-extensions-openai';

const toolService = new McpToolRegistrationService();

app.onActivity('message', async (context) => {
  // Build the agent for this turn only.
  const agent = new Agent({ name: 'Assistant', instructions: 'You are a helpful assistant.' });
  try {
    await toolService.addToolServersToAgent(agent, app.authorization, 'agentic', context, '');
    for (const server of agent.mcpServers) {
      await server.connect();
    }
    const result = await run(agent, context.activity.text ?? '');
    await context.sendActivity(result.finalOutput ?? '');
  } finally {
    await toolService.closeToolServers(agent);
  }
});
```

- Pass an empty string as the last argument to obtain the MCP token through `app.authorization` and the auth handler (`'agentic'` here), or pass a token you already have.
- Don't share one agent between turns that run at the same time.
- Add servers of your own before calling `addToolServersToAgent`, or push them into `agent.mcpServers`. They're kept and left open.

For detailed usage examples and implementation guidance, see the [Microsoft Agent 365 Tooling Documentation](https://learn.microsoft.com/microsoft-agent-365/developer/tooling?tabs=nodejs).

## Changes in version 3

- **New: `closeToolServers(agent)`** removes the servers `addToolServersToAgent` added and closes the ones it created for the agent, which also ends their MCP server sessions. If you don't call it, they're closed only after the agent and its `agent.clone()` copies are garbage collected.
- **Changed: `addToolServersToAgent`** first removes the servers an earlier call added to the agent, even if the current call fails, and closes the ones it created. Earlier versions kept adding servers to an agent reused across turns. A new `agent.mcpServers` array is assigned, so `agent.clone()` copies that share the old array aren't changed.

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
