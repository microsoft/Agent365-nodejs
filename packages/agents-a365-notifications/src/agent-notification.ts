// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { AgentApplication, TurnState, RouteHandler, Selector, TurnContext } from '@microsoft/agents-hosting';
import { createAgentNotificationActivity } from './models/agent-notification-activity';
import { AgentNotificationHandler } from './extensions';
import {
  AGENTS_CHANNEL,
  AGENTS_EMAIL_SUBCHANNEL,
  AGENTS_EXCEL_SUBCHANNEL,
  AGENTS_WORD_SUBCHANNEL,
  AGENTS_POWERPOINT_SUBCHANNEL,
  AGENT_LIFECYCLE,
  USER_CREATED_LIFECYCLE_EVENT,
  USER_WORKLOAD_ONBOARDING_LIFECYCLE_EVENT,
  USER_DELETED_LIFECYCLE_EVENT,
  USER_UNDELETED_LIFECYCLE_EVENT,
  USER_UPDATED_LIFECYCLE_EVENT,
  USER_MANAGER_UPDATED_LIFECYCLE_EVENT,
  USER_ENABLED_LIFECYCLE_EVENT,
  USER_DISABLED_LIFECYCLE_EVENT
} from './constants';

/**
 * Helper function to check if an activity is an agentic request.
 */
function isAgenticRequest(turnContext: TurnContext): boolean {
  if (!turnContext?.activity) return false;
  const role = turnContext.activity?.recipient?.role;
  return role === 'agenticAppInstance' || role === 'agenticUser';
}

/**
 * Helper function to add a route with agentic filtering.
 */
function addAgenticRoute(
  app: AgentApplication<TurnState>,
  routeSelector: Selector,
  routeHandler: RouteHandler<TurnState>,
  isInvokeRoute = false,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  const ensureAgentic: Selector = async (turnContext) => {
    return isAgenticRequest(turnContext) && await Promise.resolve(routeSelector(turnContext));
  };

  app.addRoute(ensureAgentic, routeHandler, isInvokeRoute, rank, autoSignInHandlers);
}

/**
 * Helper function to set up handler and route
 */
function onAgentNotificationInternal(
  app: AgentApplication<TurnState>,
  channelId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: any,
  rank = 32767,
  autoSignInHandlers?: string[]) {


  const routeSelector: Selector = async (turnContext) => {
    const activity = turnContext.activity;

    // In case core JS SDK is updated to match .NET SDK, this will need to be updated.
    if (!(activity.channelId) || !isAgenticChannel(activity.channelId)) {
      return false;
    }

    if (channelId !== 'agents:*') {
      if (!isValidChannel(channelId)) return false;
      if (activity.channelId.toLowerCase() !== channelId.toLowerCase()) {
        return false;
      }
    }

    return true;
  };

  const routeHandler: RouteHandler<TurnState> = async (turnContext:TurnContext, turnState:TurnState) => {
    // Wrap the activity
    const agentNotificationActivity = createAgentNotificationActivity(turnContext.activity);

    // Call the user's handler
    return handler(turnContext, turnState, agentNotificationActivity);
  };

  addAgenticRoute(app, routeSelector, routeHandler, false, rank, autoSignInHandlers);
}

/**
 * Helper function to set up handler and route
 */
function onLifecycleNotificationInternal(
  app: AgentApplication<TurnState>,
  lifecycleEvent: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: any,
  rank = 32767,
  autoSignInHandlers?: string[]) {


  const routeSelector: Selector = async (turnContext) => {
    const activity = turnContext.activity;

    // In case core JS SDK is updated to match .NET SDK, this will need to be updated.
    if (!(activity.channelId) || !isAgenticChannel(activity.channelId) || !activity.valueType) {
      return false;
    }

    if (activity.name?.toLowerCase() !== AGENT_LIFECYCLE){
      return false;
    }

    // Check if the lifecycle event is valid
    if (lifecycleEvent !== '*') {
      if (!isValidLifecycleEvent(lifecycleEvent)) return false;
      if (activity.valueType.toLowerCase() !== lifecycleEvent.toLowerCase()) return false;
    }

    return true;
  };

  const routeHandler: RouteHandler<TurnState> = async (turnContext:TurnContext, turnState:TurnState) => {
    // Wrap the activity
    const agentNotificationActivity = createAgentNotificationActivity(turnContext.activity);

    // Call the user's handler
    return handler(turnContext, turnState, agentNotificationActivity);
  };

  addAgenticRoute(app, routeSelector, routeHandler, false, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for agent notifications.
 *
 * @param this - The agent application
 * @param channelId - The channel id to filter notifications on
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgentNotification(
  this: AgentApplication<TurnState>,
  channelId: string,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onAgentNotificationInternal(this, channelId, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler specifically for email notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticEmailNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onAgentNotificationInternal(this, AGENTS_EMAIL_SUBCHANNEL, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler specifically for Word notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticWordNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onAgentNotificationInternal(this, AGENTS_WORD_SUBCHANNEL, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler specifically for Excel notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticExcelNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onAgentNotificationInternal(this, AGENTS_EXCEL_SUBCHANNEL, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler specifically for PowerPoint notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticPowerPointNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onAgentNotificationInternal(this, AGENTS_POWERPOINT_SUBCHANNEL, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for all lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onLifecycleNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, '*', handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for agentic user identity created lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserIdentityCreatedNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_CREATED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for agentic user workload onboarding updated lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserWorkloadOnboardingNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_WORKLOAD_ONBOARDING_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for agentic user deleted lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserIdentityDeletedNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_DELETED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for user identity undeleted lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserIdentityUndeletedNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_UNDELETED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for user identity updated lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserIdentityUpdatedNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_UPDATED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for user manager updated lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserManagerUpdatedNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_MANAGER_UPDATED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for user enabled lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserEnabledNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_ENABLED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Registers a route handler for user disabled lifecycle notifications.
 *
 * @param this - The agent application
 * @param handler - The notification handler
 * @param rank - Rank order in which to evaluate this
 * @param autoSignInHandlers - handlers
 */
function onAgenticUserDisabledNotification(
  this: AgentApplication<TurnState>,
  handler: AgentNotificationHandler<TurnState>,
  rank = 32767,
  autoSignInHandlers?: string[]
): void {
  onLifecycleNotificationInternal(this, USER_DISABLED_LIFECYCLE_EVENT, handler, rank, autoSignInHandlers);
}

/**
 * Checks if the given channel ID is an agentic channel.
 */
function isAgenticChannel(channelId: string): boolean {
  return channelId.toLowerCase().startsWith(AGENTS_CHANNEL);
}

/**
 * Validates if a sub-channel is supported.
 */
function isValidChannel(channel: string): boolean {
  const validChannels = [
    AGENTS_EMAIL_SUBCHANNEL,
    AGENTS_EXCEL_SUBCHANNEL,
    AGENTS_WORD_SUBCHANNEL,
    AGENTS_POWERPOINT_SUBCHANNEL,
  ];
  return validChannels.includes(channel.toLowerCase());
}

/**
 * Validates if a lifecycle event is supported.
 */
function isValidLifecycleEvent(lifecycleEvent: string): boolean {
  const validLifecycleEvents = [
    USER_CREATED_LIFECYCLE_EVENT,
    USER_WORKLOAD_ONBOARDING_LIFECYCLE_EVENT,
    USER_DELETED_LIFECYCLE_EVENT,
    USER_UNDELETED_LIFECYCLE_EVENT,
    USER_UPDATED_LIFECYCLE_EVENT,
    USER_MANAGER_UPDATED_LIFECYCLE_EVENT,
    USER_ENABLED_LIFECYCLE_EVENT,
    USER_DISABLED_LIFECYCLE_EVENT
  ];
  return validLifecycleEvents.includes(lifecycleEvent.toLowerCase());
}

declare module '@microsoft/agents-hosting' {
  /**
   * Notification routing methods that `@microsoft/agents-a365-notifications` adds to `AgentApplication`.
   * Import the package once, for example `import '@microsoft/agents-a365-notifications';`, to register them.
   */
  interface AgentApplication<TState extends TurnState> {
    /**
     * Registers a handler for agent notifications on a channel.
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     * Pass `agents:*` to handle every agent notification channel, or one of `agents:email`, `agents:word`,
     * `agents:excel`, or `agents:powerpoint`. Other channel IDs never match.
     *
     * @param channelId - The channel ID to match (case-insensitive), or `agents:*` for all agent channels.
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgentNotification(channelId: string, routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for email notifications (channel `agents:email`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     * The email is available in `agentNotificationActivity.emailNotification`.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     *
     * @example
     * ```typescript
     * import { createEmailResponseActivity } from '@microsoft/agents-a365-notifications';
     *
     * app.onAgenticEmailNotification(async (context, _state, notification) => {
     *   const email = notification.emailNotification;
     *   await context.sendActivity(createEmailResponseActivity(`<p>Received ${email?.id}</p>`));
     * });
     * ```
     */
    onAgenticEmailNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for Word notifications (channel `agents:word`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     * If the activity contains a `WpxComment` entity, it is available in `agentNotificationActivity.wpxCommentNotification`.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticWordNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for Excel notifications (channel `agents:excel`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     * If the activity contains a `WpxComment` entity, it is available in `agentNotificationActivity.wpxCommentNotification`.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticExcelNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for PowerPoint notifications (channel `agents:powerpoint`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     * If the activity contains a `WpxComment` entity, it is available in `agentNotificationActivity.wpxCommentNotification`.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticPowerPointNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for all agent lifecycle notifications.
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     * Matches activities on an `agents` channel whose name is `agentlifecycle`. The lifecycle event is in
     * `agentNotificationActivity.valueType`.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     *
     * @example
     * ```typescript
     * app.onLifecycleNotification(async (_context, _state, notification) => {
     *   console.log(`Lifecycle event: ${notification.valueType}`);
     * });
     * ```
     */
    onLifecycleNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when an agentic user identity is created (`agenticuseridentitycreated`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserCreatedNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when the workload onboarding of an agentic user is updated (`agenticuserworkloadonboardingupdated`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserWorkloadOnboardingNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when an agentic user is deleted (`agenticuserdeleted`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserDeletedNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when an agentic user is restored after deletion (`agenticuserundeleted`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserUndeletedNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when an agentic user identity is updated (`agenticuseridentityupdated`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserUpdatedNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when the manager of an agentic user is updated (`agenticusermanagerupdated`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserManagerUpdatedNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when an agentic user is enabled (`agenticuserenabled`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserEnabledNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
    /**
     * Registers a handler for the lifecycle notification sent when an agentic user is disabled (`agenticuserdisabled`).
     *
     * @remarks
     * Only activities sent to an agentic identity (recipient role `agenticAppInstance` or `agenticUser`) are routed.
     *
     * @param routeHandler - The handler to call with the parsed notification.
     * @param rank - Optional route rank. Routes are evaluated in ascending rank order. Defaults to 32767
     * (`RouteRank.Unspecified`).
     * @param autoSignInHandlers - Optional names of the authentication handlers to use for this route.
     */
    onAgenticUserDisabledNotification(routeHandler: AgentNotificationHandler<TState>, rank?: number, autoSignInHandlers?: string[]): void;
  }
}

AgentApplication.prototype.onAgentNotification = onAgentNotification;
AgentApplication.prototype.onAgenticEmailNotification = onAgenticEmailNotification;
AgentApplication.prototype.onAgenticWordNotification = onAgenticWordNotification;
AgentApplication.prototype.onAgenticExcelNotification = onAgenticExcelNotification;
AgentApplication.prototype.onAgenticPowerPointNotification = onAgenticPowerPointNotification;
AgentApplication.prototype.onLifecycleNotification = onLifecycleNotification;
AgentApplication.prototype.onAgenticUserCreatedNotification = onAgenticUserIdentityCreatedNotification;
AgentApplication.prototype.onAgenticUserWorkloadOnboardingNotification = onAgenticUserWorkloadOnboardingNotification;
AgentApplication.prototype.onAgenticUserDeletedNotification = onAgenticUserIdentityDeletedNotification;
AgentApplication.prototype.onAgenticUserUndeletedNotification = onAgenticUserIdentityUndeletedNotification;
AgentApplication.prototype.onAgenticUserUpdatedNotification = onAgenticUserIdentityUpdatedNotification;
AgentApplication.prototype.onAgenticUserManagerUpdatedNotification = onAgenticUserManagerUpdatedNotification;
AgentApplication.prototype.onAgenticUserEnabledNotification = onAgenticUserEnabledNotification;
AgentApplication.prototype.onAgenticUserDisabledNotification = onAgenticUserDisabledNotification;
