import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { CamundaClient } from "../camunda/client.js";
import { jsonContent } from "./shared.js";

export function registerIncidentTools(server: McpServer, client: CamundaClient): void {
  server.tool("list_incidents", "List active and resolved mock Camunda 8 incidents.", {}, async () => {
    const incidents = await client.listIncidents();
    return jsonContent({ incidents });
  });
}
