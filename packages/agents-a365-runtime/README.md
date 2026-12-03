# @microsoft/agents-a365-runtime

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-runtime?label=npm&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-runtime)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-runtime?label=Downloads&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-runtime)

Core runtime utilities and services for applications built with the Microsoft Agent 365 SDK. This package provides authentication, authorization, and Power Platform API discovery capabilities for building enterprise-ready AI agents.

## Requirements

- Node.js 22.0.0 or later. The package's `engines` field still says `>=18.0.0`, but `@microsoft/agents-hosting` 1.10 and later, which it installs by default, requires Node.js 22.0.0 or later.

## Installation

```bash
npm install @microsoft/agents-a365-runtime
```

## Usage

Key APIs:

- `AgenticAuthenticationService.GetAgenticUserToken()` exchanges a token for an agentic user.
- `RuntimeConfiguration` and `defaultRuntimeConfigurationProvider` resolve settings such as the cluster category, with optional per-request overrides.
- `PowerPlatformApiDiscovery` resolves Power Platform API endpoints for a cluster category.
- `Utility` decodes agent identity from tokens and builds the SDK `User-Agent` header.

For detailed usage examples and implementation guidance, see the [Microsoft Agent 365 Developer Documentation](https://learn.microsoft.com/microsoft-agent-365/developer/?tabs=nodejs).

## Changes in version 3

- `getObservabilityAuthenticationScope()` and `PROD_OBSERVABILITY_SCOPE` were removed, together with the retired Observability packages. Configure telemetry, including its authentication, with [`@microsoft/opentelemetry`](https://www.npmjs.com/package/@microsoft/opentelemetry). See the [Observability migration guide](https://github.com/microsoft/Agent365-nodejs/blob/main/docs/observability-migration.md).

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
