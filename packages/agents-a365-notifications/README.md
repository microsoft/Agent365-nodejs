# @microsoft/agents-a365-notifications

[![npm](https://img.shields.io/npm/v/@microsoft/agents-a365-notifications?label=npm&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-notifications)
[![npm Downloads](https://img.shields.io/npm/dm/@microsoft/agents-a365-notifications?label=Downloads&logo=npm)](https://www.npmjs.com/package/@microsoft/agents-a365-notifications)

Agent notification services and models for handling user notifications in applications built with the Microsoft Agent 365 SDK. This package provides type-safe notification handling for email, Word comments, and other collaboration scenarios.

## Requirements

- Node.js 22.0.0 or later. The package's `engines` field still says `>=18.0.0`, but `@microsoft/agents-hosting` and `@microsoft/agents-activity` 1.10 and later, which it installs by default, require Node.js 22.0.0 or later.

## Installation

```bash
npm install @microsoft/agents-a365-notifications
```

## Usage

Importing the package adds notification routing methods to `AgentApplication` from `@microsoft/agents-hosting`:

```typescript
import { createEmailResponseActivity } from '@microsoft/agents-a365-notifications';

app.onAgenticEmailNotification(async (context, _state, notification) => {
  const email = notification.emailNotification;
  await context.sendActivity(createEmailResponseActivity(`<p>Received ${email?.id}</p>`));
});

app.onLifecycleNotification(async (_context, _state, notification) => {
  console.log(`Lifecycle event: ${notification.valueType}`);
});
```

Other methods handle Word, Excel, and PowerPoint notifications (`onAgenticWordNotification`, `onAgenticExcelNotification`, `onAgenticPowerPointNotification`) and individual lifecycle events, such as `onAgenticUserCreatedNotification`.

For detailed usage examples and implementation guidance, see the [Microsoft Agent 365 Notification Documentation](https://learn.microsoft.com/microsoft-agent-365/developer/notification?tabs=nodejs).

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
