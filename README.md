# Microsoft Agent 365 SDK - Node.js/TypeScript

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-runtime?label=npm&logo=npm)](https://www.npmjs.com/search?q=%40microsoft%2Fagents-a365)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-runtime?label=Downloads&logo=npm)](https://www.npmjs.com/search?q=%40microsoft%2Fagents-a365)
[![Build Status](https://img.shields.io/github/actions/workflow/status/microsoft/Agent365-nodejs/.github/workflows/ci.yml?branch=main&label=Build&logo=github)](https://github.com/microsoft/Agent365-nodejs/actions)
[![License](https://img.shields.io/github/license/microsoft/Agent365-nodejs?label=License)](LICENSE.md)
[![Node.js Version](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=node.js)](https://nodejs.org/)
[![Contributors](https://img.shields.io/github/contributors/microsoft/Agent365-nodejs?label=Contributors&logo=github)](https://github.com/microsoft/Agent365-nodejs/graphs/contributors)

> #### Note:
> Use the information in this README to contribute to this open-source project. To learn about using this SDK in your projects, refer to the [Microsoft Agent 365 developer documentation](https://learn.microsoft.com/microsoft-agent-365/developer/).

> **Observability has moved.** The four Agent365 Observability packages are retired from this repository. Use [`@microsoft/opentelemetry`](https://www.npmjs.com/package/@microsoft/opentelemetry) from the [Microsoft OpenTelemetry distro](https://github.com/microsoft/opentelemetry-distro-javascript). See the **[migration guide and package-owner retirement checklist](docs/observability-migration.md)** before upgrading.

## What's new in version 3

Version 3 is a major release with breaking changes. See the [CHANGELOG](CHANGELOG.md) for details.

- **Node.js 22.12.0 or later is required.** Upgrade your deployment runtime before installing v3. Azure Identity and Microsoft 365 Agents Hosting now use patched MSAL Node 7.x.
- **Observability packages retired.** `@microsoft/agents-a365-observability`, `-observability-hosting`, `-observability-extensions-openai`, and `-observability-extensions-langchain` are no longer built or released. Use [`@microsoft/opentelemetry`](https://www.npmjs.com/package/@microsoft/opentelemetry); see the [migration guide](docs/observability-migration.md).
- **Runtime telemetry exports removed.** `getObservabilityAuthenticationScope()` and `PROD_OBSERVABILITY_SCOPE` are no longer exported by `@microsoft/agents-a365-runtime`.
- **MCP tool servers are set up per turn.** In the OpenAI, LangChain, and Claude extensions, `addToolServersToAgent` no longer carries over the MCP servers an earlier call added. Build the agent (or Claude options) for each turn.
- **New `closeToolServers(agent)`** in the OpenAI and LangChain extensions closes the MCP connections and ends the server sessions. Call it in a `finally` block when the turn ends. See the [OpenAI](packages/agents-a365-tooling-extensions-openai/README.md) and [LangChain](packages/agents-a365-tooling-extensions-langchain/README.md) package READMEs for examples.
- **`getMcpClientTools` ends the MCP server session** before it closes the connection.

The Microsoft Agent 365 SDK extends the Microsoft 365 Agents SDK with enterprise-grade notifications, runtime utilities, and development tools for platforms including M365, Teams, Copilot Studio, and Webchat.

The Microsoft Agent 365 SDK focuses on three core areas:

- **Notifications**: Agent notification services and models for handling user notifications
- **Runtime**: Core utilities and extensions for agent runtime operations
- **Tooling**: Developer tools and utilities for building sophisticated agent applications

## Survey

Please help improve the Microsoft Agent 365 SDK and CLI by taking our survey: [Agent365 SDK Integration Feedback Survey](https://forms.office.com/r/wj0edu361y)

## Current Project State

This project is in active development. Version 3 is in preview: until 3.0.0 is released, `npm install` installs the latest stable 2.x release. To try version 3, install a `3.0.0-preview` version explicitly; `npm view @microsoft/agents-a365-runtime versions` lists the published versions.

### Public npm feed

The best way to consume this SDK is via our npm packages found here: [npmjs.com](https://www.npmjs.com/search?q=%40microsoft%2Fagents-a365). All packages begin with **@microsoft/agents-a365**.

## Working with this codebase

### Prerequisites

- Node.js 22.12.0 or later to run the v3 packages; 22.13.0 or later to build this repository. When upgrading from v2, update your deployment runtime before installing v3.
- pnpm package manager
- Git

### Building the project

1. Clone the repository:

   ```bash
   git clone https://github.com/microsoft/Agent365-nodejs.git
   cd Agent365-nodejs
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Build the packages:

   ```bash
   # Build all packages
   pnpm build
   ```

4. Run tests:

   ```bash
   pnpm test
   ```

For more detailed build instructions, see the [HOW_TO_BUILD.md](HOW_TO_BUILD.md).

## Project Structure

- **packages/agents-a365-notifications**: Microsoft Agent 365 Notifications SDK - Agent notification services and models
- **packages/agents-a365-runtime**: Microsoft Agent 365 Runtime - Core runtime utilities and extensions
- **packages/agents-a365-tooling**: Microsoft Agent 365 Tooling SDK - Agent tooling and MCP integration
- **packages/agents-a365-tooling-extensions-claude**: Claude/Anthropic tooling extensions
- **packages/agents-a365-tooling-extensions-langchain**: LangChain tooling extensions
- **packages/agents-a365-tooling-extensions-openai**: OpenAI tooling extensions
- For sample applications, see the [Microsoft Agent 365 SDK Samples repository](https://github.com/microsoft/Agent365-Samples)
- **tests/**: SDK unit tests and release artifact safeguards

## Support

For issues, questions, or feedback, see [SUPPORT.md](SUPPORT.md) for the support policy and available resources:

- **Issues**: Please file issues in the [GitHub Issues](https://github.com/microsoft/Agent365-nodejs/issues) section
- **Documentation**: See the [Microsoft Agent 365 developer documentation](https://learn.microsoft.com/microsoft-agent-365/developer/)
- **Security**: For security issues, please see [SECURITY.md](SECURITY.md)

## Contributing

This project welcomes contributions and suggestions. Most contributions require you to agree to a Contributor License Agreement (CLA) declaring that you have the right to, and actually do, grant us the rights to use your contribution. For details, visit <https://cla.opensource.microsoft.com>.

When you submit a pull request, a CLA bot will automatically determine whether you need to provide a CLA and decorate the PR appropriately (e.g., status check, comment). Simply follow the instructions provided by the bot. You will only need to do this once across all repos using our CLA.

This project has adopted the [Microsoft Open Source Code of Conduct](https://opensource.microsoft.com/codeofconduct/). For more information see the [Code of Conduct FAQ](https://opensource.microsoft.com/codeofconduct/faq/) or contact [opencode@microsoft.com](mailto:opencode@microsoft.com) with any additional questions or comments.

## Useful Links

### Microsoft 365 Agents SDK

The core SDK for building conversational AI agents for Microsoft 365 platforms.

- [Microsoft 365 Agents SDK - C# /.NET repository](https://github.com/Microsoft/Agents-for-net)
- [Microsoft 365 Agents SDK - NodeJS /TypeScript repository](https://github.com/Microsoft/Agents-for-js)
- [Microsoft 365 Agents SDK - Python repository](https://github.com/Microsoft/Agents-for-python)
- [Microsoft 365 Agents documentation](https://learn.microsoft.com/microsoft-365/agents-sdk/)

### Microsoft Agent 365 SDK

Enterprise-grade extensions for notifications, runtime utilities, and developer tools. Application telemetry is provided separately by the Microsoft OpenTelemetry distro.

- [Microsoft Agent 365 SDK - C# /.NET  repository](https://github.com/microsoft/Agent365-dotnet)
- [Microsoft Agent 365 SDK - Python repository](https://github.com/microsoft/Agent365-python)
- [Microsoft Agent 365 SDK - Node.js/TypeScript repository](https://github.com/microsoft/Agent365-nodejs) - You are here
- [Microsoft Agent 365 SDK Samples repository](https://github.com/microsoft/Agent365-Samples)
- [Microsoft Agent 365 developer documentation](https://learn.microsoft.com/microsoft-agent-365/developer/)

### Additional Resources

- [Node.js documentation](https://learn.microsoft.com/javascript/api/?view=m365-agents-sdk&preserve-view=true)

## Trademarks

*Microsoft, Windows, Microsoft Azure and/or other Microsoft products and services referenced in the documentation may be either trademarks or registered trademarks of Microsoft in the United States and/or other countries. The licenses for this project do not grant you rights to use any Microsoft names, logos, or trademarks. Microsoft's general trademark guidelines can be found at http://go.microsoft.com/fwlink/?LinkID=254653.*

## License

Copyright (c) Microsoft Corporation. All rights reserved.

Licensed under the MIT License - see the [LICENSE](LICENSE.md) file for details.
