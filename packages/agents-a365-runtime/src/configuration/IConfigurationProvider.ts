// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

/**
 * Generic interface for providing configuration.
 * Each package defines its own configuration type T.
 *
 * @typeParam T - The configuration type this provider returns.
 */
export interface IConfigurationProvider<T> {
  /**
   * Gets the configuration.
   * @returns The configuration instance. Its getters can return different values per request when
   * it was created with override functions.
   */
  getConfiguration(): T;
}
