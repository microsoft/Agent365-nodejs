// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { TurnContext, TurnState } from '@microsoft/agents-hosting';
import { AgentNotificationActivity } from '../models/agent-notification-activity';

/**
 * Type definition for an agent notification handler function.
 * Handles agent notification activities with strongly-typed notification data.
 *
 * @param turnContext - The turn context
 * @param turnState - The turn state
 * @param agentNotificationActivity - The parsed notification activity containing notification types
 * @returns A promise that settles when the notification has been handled.
 * @typeParam TState - The turn state type of the agent application.
 */
export type AgentNotificationHandler<TState extends TurnState = TurnState> = (
  turnContext: TurnContext,
  turnState: TState,
  agentNotificationActivity: AgentNotificationActivity
) => Promise<void>;
