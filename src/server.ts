import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { CamundaClient } from "./camunda/client.js";
import { registerIncidentTools } from "./tools/incidents.js";
import { registerProcessDefinitionTools } from "./tools/processDefinitions.js";
import { registerProcessInstanceTools } from "./tools/processInstances.js";

export function createCamundaMcpServer(client: CamundaClient): McpServer {
  const server = new McpServer({
    name: "camunda-process-copilot",
    version: "1.0.0"
  });

  registerProcessDefinitionTools(server, client);
  registerProcessInstanceTools(server, client);
  registerIncidentTools(server, client);

  return server;
}
