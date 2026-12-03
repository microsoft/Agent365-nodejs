// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

/**
 * Enum representing the types of notifications that can be received.
 *
 * @remarks
 * Set on `AgentNotificationActivity.notificationType` by `createAgentNotificationActivity`.
 */
export enum NotificationType {
  /** The activity has no recognized notification entity and isn't a lifecycle notification. */
  Unknown = 0,
  /** The activity contains a `WpxComment` entity, a comment in a Word, Excel, or PowerPoint document. */
  WpxComment = 1,
  /** The activity contains an `EmailReference` entity. */
  EmailNotification = 2,
  /** The activity is an agent lifecycle notification: its name is `agentlifecycle` and it has no entities. */
  AgentLifecycleNotification = 3,
}