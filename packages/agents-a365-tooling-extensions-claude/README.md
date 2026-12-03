# @microsoft/agents-a365-tooling-extensions-claude

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-tooling-extensions-claude?label=npm&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-claude)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-tooling-extensions-claude?label=Downloads&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-claude)

Claude SDK integration for the Microsoft Agent 365 Tooling SDK. This package enables seamless integration of MCP (Model Context Protocol) tool servers with Anthropic's Claude, providing automatic tool discovery and registration.

## Requirements

- Node.js 22.0.0 or later. The package's `engines` field still says `>=18.0.0`, but `@microsoft/agents-hosting` 1.10 and later, which it installs by default, requires Node.js 22.0.0 or later.
- The [Claude Agent SDK](https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk) (`@anthropic-ai/claude-agent-sdk`), which this package depends on.

## Installation

```bash
npm install @microsoft/agents-a365-tooling-extensions-claude
```

## Usage

Build the options for each turn, for example by copying shared base options, and call `addToolServersToAgent` before passing them to `query()`:

```typescript
import { query, type Options } from '@anthropic-ai/claude-agent-sdk';
import { McpToolRegistrationService } from '@microsoft/agents-a365-tooling-extensions-claude';

const toolService = new McpToolRegistrationService();
const baseOptions: Options = { systemPrompt: 'You are a helpful assistant.' };

app.onActivity('message', async (context) => {
  // Build the options for this turn only.
  const options: Options = { ...baseOptions };
  await toolService.addToolServersToAgent(options, app.authorization, 'agentic', context, '');
  for await (const message of query({ prompt: context.activity.text ?? '', options })) {
    if (message.type === 'result' && message.subtype === 'success') {
      await context.sendActivity(message.result);
    }
  }
});
```

- `addToolServersToAgent` sets `options.mcpServers` and appends an `allowedTools` entry for each discovered tool. It assigns new values, so `baseOptions` isn't changed.
- Pass an empty string as the last argument to obtain the MCP token through `app.authorization` and the auth handler (`'agentic'` here), or pass a token you already have.
- Don't share one options object between turns that run at the same time, and don't build options for a turn by deep-copying (for example with `structuredClone`) options that `addToolServersToAgent` registered on.
- There's no `closeToolServers` in this package: the Claude Agent SDK manages the MCP connections, and `addToolServersToAgent` ends the session it opens to list each server's tools.

For detailed usage examples and implementation guidance, see the [Microsoft Agent 365 Tooling Documentation](https://learn.microsoft.com/microsoft-agent-365/developer/tooling?tabs=nodejs).

## Changes in version 3

- **Changed: `addToolServersToAgent`** first removes the servers, and the `allowedTools` entries, an earlier call added to the same options, even if the current call fails. Entries you add are kept. Earlier versions kept adding servers to options reused across turns.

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
