// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

/**
 * Configuration of one MCP tool server, as returned by `McpToolServerConfigurationService.listToolServers`.
 */
export interface MCPServerConfig {
  /** The name of the MCP server. The orchestrator extensions use it as the server key or name. */
  mcpServerName: string;
  /** The URL of the MCP server endpoint. */
  url: string;
  /**
   * Optional HTTP headers to send to the server. `listToolServers` sets the `Authorization` header with
   * a token for the server's audience.
   */
  headers?: Record<string, string>;
  /**
   * Optional token audience of the server: its own app ID (V2 servers) or the shared tooling gateway
   * app ID (V1 servers). When undefined, the server is treated as a V1 server.
   */
  audience?: string;   // per-server AppId (V2) or ATG AppId (V1) — undefined = treat as V1
  /** Optional permission scope to request for the server, for example `Tools.ListInvoke.All` (V2) or `McpServers.Mail.All` (V1). */
  scope?: string;      // e.g. "Tools.ListInvoke.All" (V2) or "McpServers.Mail.All" (V1)
  /** Optional publisher of the server. */
  publisher?: string;
}

/**
 * One server entry in `ToolingManifest.json`, which `McpToolServerConfigurationService` reads in
 * development mode.
 *
 * @remarks
 * Each entry must set `mcpServerName`, `mcpServerUniqueName`, or both. When `url` is omitted, the URL
 * is built from the server name and the MCP platform endpoint.
 */
export type MCPServerManifestEntry = {
  url?: string;
  headers?: Record<string, string>;
  audience?: string;
  scope?: string;
  publisher?: string;
} & (
  | { mcpServerName: string; mcpServerUniqueName?: string }
  | { mcpServerUniqueName: string; mcpServerName?: string }
);

/**
 * A tool listed by an MCP server, as returned by `McpToolServerConfigurationService.getMcpClientTools`.
 */
export interface McpClientTool {
  /** The name of the tool. */
  name: string;
  /** Optional description of the tool. */
  description?: string;
  /** The JSON Schema of the tool's input. */
  inputSchema: InputSchema;
}

/**
 * The JSON Schema that describes the input of an MCP tool.
 */
export interface InputSchema {
  /** The JSON Schema type of the input, typically `object`. */
  type: string;
  /** Optional JSON Schemas of the input properties, keyed by property name. */
  properties?: Record<string, object>;
  /** Optional names of the required input properties. */
  required?: string[];
  /** Optional value that indicates whether properties not listed in `properties` are allowed. */
  additionalProperties?: boolean;
}

/**
 * Options for MCP tooling requests.
 */
export interface ToolOptions {
  /**
   * Optional name of the orchestrator that makes the request, for example `OpenAI`, `LangChain`, or
   * `Claude`. It is included in the `User-Agent` header.
   */
  orchestratorName?: string;
}