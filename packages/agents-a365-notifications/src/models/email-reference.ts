// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { Entity } from '@microsoft/agents-activity';

/**
 * Represents an email notification entity.
 */
export interface EmailReference extends Entity {
  /**
   * The type of the entity. Always 'emailNotification'.
   */
  type: 'emailNotification';

  /**
   * The ID of the email.
   */
  id?: string;

  /**
   * The conversation ID associated with the email.
   */
  conversationId?: string;

  /**
   * The HTML body content of the email.
   */
  htmlBody?: string;
}

/**
 * The entity type name for email notifications.
 */
export const EMAIL_NOTIFICATION_TYPE = 'emailNotification';

/**
 * Type guard to check if an entity is an EmailReference.
 * @param entity The activity entity to check.
 * @returns `true` if the entity's type is `emailNotification` (case-insensitive); otherwise `false`.
 */
export function isEmailReference(entity: Entity): entity is EmailReference {
  return entity?.type?.toLowerCase() === EMAIL_NOTIFICATION_TYPE.toLowerCase();
}

/**
 * Factory function to create an EmailReference entity.
 * @param id Optional ID of the email.
 * @param conversationId Optional conversation ID associated with the email.
 * @param htmlBody Optional HTML body content of the email.
 * @returns An EmailReference entity with type `emailNotification`.
 */
export function createEmailReference(
  id?: string,
  conversationId?: string,
  htmlBody?: string
): EmailReference {
  return {
    type: 'emailNotification',
    id,
    conversationId,
    htmlBody,
  };
}
