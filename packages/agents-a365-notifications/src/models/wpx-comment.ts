// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { Entity } from '@microsoft/agents-activity';

/**
 * Represents a Word (WPX) comment notification entity.
 */
export interface WpxComment extends Entity {
  /**
   * The type of the entity. Always 'WpxComment'.
   */
  type: 'WpxComment';

  /**
   * The OData ID of the comment.
   */
  odataId?: string;

  /**
   * The ID of the document.
   */
  documentId?: string;

  /**
   * The ID of the initiating comment.
   */
  initiatingCommentId?: string;

  /**
   * The ID of the subject comment.
   */
  subjectCommentId?: string;
}

/**
 * The entity type name for WPX comments.
 */
export const WPX_COMMENT_TYPE = 'WpxComment';

/**
 * Type guard to check if an entity is a WpxComment.
 * @param entity The activity entity to check.
 * @returns `true` if the entity's type is `WpxComment` (case-insensitive); otherwise `false`.
 */
export function isWpxComment(entity: Entity): entity is WpxComment {
  return entity?.type?.toLowerCase() === WPX_COMMENT_TYPE.toLowerCase();
}

/**
 * Factory function to create a WpxComment entity.
 * @param odataId Optional OData ID of the comment.
 * @param documentId Optional ID of the document.
 * @param initiatingCommentId Optional ID of the initiating comment.
 * @param subjectCommentId Optional ID of the subject comment.
 * @returns A WpxComment entity with type `WpxComment`.
 */
export function createWpxComment(
  odataId?: string,
  documentId?: string,
  initiatingCommentId?: string,
  subjectCommentId?: string
): WpxComment {
  return {
    type: 'WpxComment',
    odataId,
    documentId,
    initiatingCommentId,
    subjectCommentId,
  };
}
