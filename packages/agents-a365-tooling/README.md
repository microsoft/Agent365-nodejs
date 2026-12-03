# @microsoft/agents-a365-tooling

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-tooling?label=npm&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-tooling?label=Downloads&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-tooling)

Core tooling functionality for MCP (Model Context Protocol) tool server management in applications built with the Microsoft Agent 365 SDK. This package provides the foundation for discovering, registering, and managing tool servers across different AI frameworks.

## Requirements

- Node.js 22.0.0 or later. The package's `engines` field still says `>=18.0.0`, but `@microsoft/agents-hosting` 1.10 and later, which it installs by default, requires Node.js 22.0.0 or later.

## Installation

```bash
npm install @microsoft/agents-a365-tooling
```

## Usage

Most applications use one of the orchestrator extensions, which build on this package:

- [`@microsoft/agents-a365-tooling-extensions-openai`](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-openai) for the OpenAI Agents SDK
- [`@microsoft/agents-a365-tooling-extensions-langchain`](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-langchain) for LangChain
- [`@microsoft/agents-a365-tooling-extensions-claude`](https://www.npmjs.com/package/@microsoft/agents-a365-tooling-extensions-claude) for the Claude Agent SDK

`McpToolServerConfigurationService.listToolServers()` discovers the MCP servers available to an agent. In development (`NODE_ENV=development`), it reads `ToolingManifest.json`; otherwise, it queries the Agent 365 tooling gateway. `getMcpClientTools()` lists the tools of one server.

For detailed usage examples and implementation guidance, see the [Microsoft Agent 365 Tooling Documentation](https://learn.microsoft.com/microsoft-agent-365/developer/tooling?tabs=nodejs).

## Changes in version 3

- `getMcpClientTools()` now ends the MCP server session before it closes the connection, also when listing the tools fails. Earlier versions left a session open on the server for each call.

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
