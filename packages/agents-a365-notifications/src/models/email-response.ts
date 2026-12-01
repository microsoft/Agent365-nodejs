// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { Activity, Entity } from '@microsoft/agents-activity';

/**
 * Represents an email response entity to be sent back.
 */
export interface EmailResponse extends Entity {
  /**
   * The type of the entity. Always 'emailResponse'.
   */
  type: 'emailResponse';

  /**
   * The HTML body content of the email response.
   */
  htmlBody?: string;
}

/**
 * The entity type name for email responses.
 */
export const EMAIL_RESPONSE_TYPE = 'emailResponse';

/**
 * Factory function to create an EmailResponse entity.
 * @param htmlBody Optional HTML body content of the response. Defaults to an empty string.
 * @returns An EmailResponse entity with type `emailResponse`.
 */
export function createEmailResponse(htmlBody?: string): EmailResponse {
  return {
    type: 'emailResponse',
    htmlBody: htmlBody ?? '',
  };
}

/**
 * Creates an activity with an EmailResponse entity
 * @param emailResponseHtmlBody - (Optional) The HTML body content for the email response
 * @returns A message activity containing the EmailResponse entity
 *
 * @example
 * ```typescript
 * app.onAgenticEmailNotification(async (context) => {
 *   await context.sendActivity(createEmailResponseActivity('<p>Thanks, I am on it.</p>'));
 * });
 * ```
 */
export function createEmailResponseActivity(emailResponseHtmlBody?: string): Activity {
  return Activity.fromObject({
    type: 'message',
    entities: [createEmailResponse(emailResponseHtmlBody)]
  });
}
