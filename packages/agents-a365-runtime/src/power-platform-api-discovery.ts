// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

/**
 * Cluster categories for Power Platform API discovery.
 * String enum provides both compile-time type safety and runtime validation.
 *
 * @remarks
 * The value is usually read from the `CLUSTER_CATEGORY` environment variable through
 * `RuntimeConfiguration.clusterCategory`, which defaults to `prod`.
 */
export enum ClusterCategory {
  /** Local development. Endpoints use the `api.powerplatform.localhost` host. */
  local = 'local',
  /** Development cluster. Endpoints use the production `api.powerplatform.com` host. */
  dev = 'dev',
  /** Test cluster. Endpoints use the production `api.powerplatform.com` host. */
  test = 'test',
  /** Pre-production cluster. Endpoints use the production `api.powerplatform.com` host. */
  preprod = 'preprod',
  /** First release cluster. Endpoints use the `api.powerplatform.com` host. */
  firstrelease = 'firstrelease',
  /** Production (public cloud). This is the default. Endpoints use the `api.powerplatform.com` host. */
  prod = 'prod',
  /** US Government cloud. Endpoints use the `api.gov.powerplatform.microsoft.us` host. */
  gov = 'gov',
  /** US Government High cloud. Endpoints use the `api.high.powerplatform.microsoft.us` host. */
  high = 'high',
  /** US Department of Defense cloud. Endpoints use the `api.appsplatform.us` host. */
  dod = 'dod',
  /** Cloud operated by 21Vianet in China. Endpoints use the `api.powerplatform.partner.microsoftonline.cn` host. */
  mooncake = 'mooncake',
  /** Sovereign cloud. Endpoints use the `api.powerplatform.eaglex.ic.gov` host. */
  ex = 'ex',
  /** Sovereign cloud. Endpoints use the `api.powerplatform.microsoft.scloud` host. */
  rx = 'rx',
}

/**
 * Resolves Power Platform API host names, token audiences, and tenant-specific endpoints for a
 * cluster category.
 *
 * @example
 * ```typescript
 * import { ClusterCategory, PowerPlatformApiDiscovery } from '@microsoft/agents-a365-runtime';
 *
 * const discovery = new PowerPlatformApiDiscovery(ClusterCategory.prod);
 * discovery.getTokenAudience(); // 'https://api.powerplatform.com'
 * discovery.getTenantEndpoint('e3064512-cc6d-4703-be71-a2ecaecaa98a');
 * // 'e3064512cc6d4703be71a2ecaecaa9.8a.tenant.api.powerplatform.com'
 * ```
 */
export class PowerPlatformApiDiscovery {
  /** The cluster category whose endpoints this instance resolves. */
  readonly clusterCategory: ClusterCategory;

  /**
   * Creates a discovery instance for a cluster category.
   * @param clusterCategory The cluster category whose endpoints to resolve.
   */
  constructor(clusterCategory: ClusterCategory) {
    this.clusterCategory = clusterCategory;
  }

  /**
   * Gets the token audience for the Power Platform API in this cluster.
   * @returns The audience URL, for example `https://api.powerplatform.com`.
   * @throws Error if {@link PowerPlatformApiDiscovery.clusterCategory} isn't a valid {@link ClusterCategory}.
   */
  public getTokenAudience(): string {
    return `https://${this._getEnvironmentApiHostNameSuffix()}`;
  }

  /**
   * Gets the host name of the Power Platform API in this cluster.
   * @returns The host name without a scheme, for example `api.powerplatform.com`.
   * @throws Error if {@link PowerPlatformApiDiscovery.clusterCategory} isn't a valid {@link ClusterCategory}.
   */
  public getTokenEndpointHost(): string {
    return this._getEnvironmentApiHostNameSuffix();
  }

  /**
   * Gets the tenant-specific Power Platform API host name.
   * @param tenantId The tenant ID. Only letters, digits, and dashes are allowed.
   * @returns The tenant host name without a scheme, for example
   * `e3064512cc6d4703be71a2ecaecaa9.8a.tenant.api.powerplatform.com`.
   * @throws Error if the tenant ID contains other characters or is too short.
   */
  public getTenantEndpoint(tenantId: string): string {
    return this._generatePowerPlatformApiDomain(tenantId);
  }

  /**
   * Gets the tenant-specific Power Platform API host name of the tenant's island cluster.
   * @param tenantId The tenant ID. Only letters, digits, and dashes are allowed.
   * @returns The island cluster host name without a scheme. It is the
   * {@link PowerPlatformApiDiscovery.getTenantEndpoint} host name prefixed with `il-`.
   * @throws Error if the tenant ID contains other characters or is too short.
   */
  public getTenantIslandClusterEndpoint(tenantId: string): string {
    return this._generatePowerPlatformApiDomain(tenantId, 'il-');
  }

  private _generatePowerPlatformApiDomain(
    hostNameIdentifier: string,
    hostNamePrefix: string = ''
  ): string {
    if (!/^[a-zA-Z0-9-]+$/.test(hostNameIdentifier)) {
      throw new Error(
        `Cannot generate Power Platform API endpoint because the tenant identifier contains invalid host name characters, only alphanumeric and dash characters are expected: ${hostNameIdentifier}`
      );
    }

    const hostNameInfix = 'tenant';
    const hexNameSuffixLength = this._getHexApiSuffixLength();
    const hexName = hostNameIdentifier.toLowerCase().replace(/-/g, '');

    if (hexNameSuffixLength >= hexName.length) {
      throw new Error(
        `Cannot generate Power Platform API endpoint because the normalized tenant identifier must be at least ${
          hexNameSuffixLength + 1
        } characters in length: ${hexName}`
      );
    }

    const hexNameSuffix = hexName.substring(
      hexName.length - hexNameSuffixLength
    );
    const hexNamePrefix = hexName.substring(
      0,
      hexName.length - hexNameSuffixLength
    );
    const hostNameSuffix = this._getEnvironmentApiHostNameSuffix();

    return `${hostNamePrefix}${hexNamePrefix}.${hexNameSuffix}.${hostNameInfix}.${hostNameSuffix}`;
  }

  private _getHexApiSuffixLength(): number {
    switch (this.clusterCategory) {
    case ClusterCategory.firstrelease:
    case ClusterCategory.prod:
      return 2;
    default:
      return 1;
    }
  }

  private _getEnvironmentApiHostNameSuffix(): string {
    const apiHostNameSuffixMap: Readonly<Record<ClusterCategory, string>> = {
      local: 'api.powerplatform.localhost',
      dev: 'api.powerplatform.com', //default to prod
      test: 'api.powerplatform.com', //default to prod
      preprod: 'api.powerplatform.com', //default to prod
      firstrelease: 'api.powerplatform.com',
      prod: 'api.powerplatform.com',
      gov: 'api.gov.powerplatform.microsoft.us',
      high: 'api.high.powerplatform.microsoft.us',
      dod: 'api.appsplatform.us',
      mooncake: 'api.powerplatform.partner.microsoftonline.cn',
      ex: 'api.powerplatform.eaglex.ic.gov',
      rx: 'api.powerplatform.microsoft.scloud',
    };
    const suffix = apiHostNameSuffixMap[this.clusterCategory];
    if (!suffix) {
      throw new Error(
        `Invalid ClusterCategory value: ${this.clusterCategory}`
      );
    }
    return suffix;
  }
}
