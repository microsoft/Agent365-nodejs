// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import { ClusterCategory } from '../power-platform-api-discovery';
import { RuntimeConfigurationOptions } from './RuntimeConfigurationOptions';

/**
 * Base configuration class for Agent365 SDK.
 * Other packages extend this to add their own settings.
 *
 * Override functions are called on each property access, enabling dynamic
 * resolution from async context (e.g., OpenTelemetry baggage) per-request.
 */
export class RuntimeConfiguration {
  /** The override functions passed to the constructor, or an empty object. */
  protected readonly overrides: RuntimeConfigurationOptions;

  /**
   * Parse an environment variable as a boolean.
   * Recognizes 'true', '1', 'yes', 'on' (case-insensitive) as true; all other values as false.
   * @param envValue The environment variable value, or `undefined` if it isn't set.
   * @returns `true` if the value is recognized as true; otherwise `false`.
   */
  public static parseEnvBoolean(envValue: string | undefined): boolean {
    if (!envValue) return false;
    return ['true', '1', 'yes', 'on'].includes(envValue.toLowerCase());
  }

  /**
   * Parse an environment variable as an integer, returning fallback if invalid or not set.
   * @param envValue The environment variable value, or `undefined` if it isn't set.
   * @param fallback The value to return if `envValue` is empty or isn't an integer.
   * @returns The parsed base-10 integer, or `fallback`.
   */
  public static parseEnvInt(envValue: string | undefined, fallback: number): number {
    if (!envValue) return fallback;
    const parsed = parseInt(envValue, 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  /**
   * Creates a runtime configuration.
   * @param overrides Optional override functions. Each one is called on every access of the
   * matching property and takes precedence over the environment variable.
   */
  constructor(overrides?: RuntimeConfigurationOptions) {
    this.overrides = overrides ?? {};
  }

  /**
   * The cluster category of the environment the agent runs in.
   *
   * @remarks
   * Resolved in this order: the `clusterCategory` override, the `CLUSTER_CATEGORY` environment
   * variable (case-insensitive; invalid values are ignored), then {@link ClusterCategory.prod}.
   */
  get clusterCategory(): ClusterCategory {
    if (this.overrides.clusterCategory) {
      return this.overrides.clusterCategory();
    }
    const envValue = process.env.CLUSTER_CATEGORY;
    if (envValue) {
      const normalized = envValue.toLowerCase();
      if (Object.values(ClusterCategory).includes(normalized as ClusterCategory)) {
        return normalized as ClusterCategory;
      }
      // Invalid value - fall through to default
    }
    return ClusterCategory.prod;
  }

  /**
   * Whether the cluster is a development environment (local or dev).
   * Based on clusterCategory.
   */
  get isDevelopmentEnvironment(): boolean {
    return [ClusterCategory.local, ClusterCategory.dev].includes(this.clusterCategory);
  }

  /**
   * Whether NODE_ENV indicates development mode.
   * Returns true when NODE_ENV is 'development' (case-insensitive).
   * This is the standard Node.js way of indicating development mode.
   */
  get isNodeEnvDevelopment(): boolean {
    const override = this.overrides.isNodeEnvDevelopment?.();
    if (override !== undefined) return override;

    const nodeEnv = process.env.NODE_ENV ?? '';
    return nodeEnv.toLowerCase() === 'development';
  }
}
