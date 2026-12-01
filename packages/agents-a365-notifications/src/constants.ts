// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

/**
 * Channel ID prefix of agent notification activities (`agents`).
 *
 * @remarks
 * Notification routes only match activities whose channel ID starts with this prefix.
 */
export const AGENTS_CHANNEL = 'agents';

/**
 * Channel ID of email notifications (`agents:email`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticEmailNotification`.
 */
export const AGENTS_EMAIL_SUBCHANNEL = 'agents:email';

/**
 * Channel ID of Excel notifications (`agents:excel`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticExcelNotification`.
 */
export const AGENTS_EXCEL_SUBCHANNEL = 'agents:excel';

/**
 * Channel ID of Word notifications (`agents:word`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticWordNotification`.
 */
export const AGENTS_WORD_SUBCHANNEL = 'agents:word';

/**
 * Channel ID of PowerPoint notifications (`agents:powerpoint`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticPowerPointNotification`.
 */
export const AGENTS_POWERPOINT_SUBCHANNEL = 'agents:powerpoint';

/**
 * Activity name of agent lifecycle notifications (`agentlifecycle`).
 *
 * @remarks
 * The lifecycle event is carried in the activity's `valueType`. Matched by
 * `AgentApplication.onLifecycleNotification` and the event-specific lifecycle handlers.
 */
export const AGENT_LIFECYCLE = 'agentlifecycle';

/**
 * Lifecycle event sent when an agentic user identity is created (`agenticuseridentitycreated`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserCreatedNotification`.
 */
export const USER_CREATED_LIFECYCLE_EVENT = 'agenticuseridentitycreated';

/**
 * Lifecycle event sent when the workload onboarding of an agentic user is updated
 * (`agenticuserworkloadonboardingupdated`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserWorkloadOnboardingNotification`.
 */
export const USER_WORKLOAD_ONBOARDING_LIFECYCLE_EVENT = 'agenticuserworkloadonboardingupdated';

/**
 * Lifecycle event sent when an agentic user is deleted (`agenticuserdeleted`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserDeletedNotification`.
 */
export const USER_DELETED_LIFECYCLE_EVENT = 'agenticuserdeleted';

/**
 * Lifecycle event sent when an agentic user is restored after deletion (`agenticuserundeleted`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserUndeletedNotification`.
 */
export const USER_UNDELETED_LIFECYCLE_EVENT = 'agenticuserundeleted';

/**
 * Lifecycle event sent when an agentic user identity is updated (`agenticuseridentityupdated`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserUpdatedNotification`.
 */
export const USER_UPDATED_LIFECYCLE_EVENT = 'agenticuseridentityupdated';

/**
 * Lifecycle event sent when the manager of an agentic user is updated (`agenticusermanagerupdated`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserManagerUpdatedNotification`.
 */
export const USER_MANAGER_UPDATED_LIFECYCLE_EVENT = 'agenticusermanagerupdated';

/**
 * Lifecycle event sent when an agentic user is enabled (`agenticuserenabled`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserEnabledNotification`.
 */
export const USER_ENABLED_LIFECYCLE_EVENT = 'agenticuserenabled';

/**
 * Lifecycle event sent when an agentic user is disabled (`agenticuserdisabled`).
 *
 * @remarks
 * Matched by `AgentApplication.onAgenticUserDisabledNotification`.
 */
export const USER_DISABLED_LIFECYCLE_EVENT = 'agenticuserdisabled';