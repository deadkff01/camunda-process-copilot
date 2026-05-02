#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { MockCamundaClient } from "./camunda/mockClient.js";
import { createCamundaMcpServer } from "./server.js";

async function main(): Promise<void> {
  const camundaClient = new MockCamundaClient();
  const server = createCamundaMcpServer(camundaClient);
  const transport = new StdioServerTransport();

  await server.connect(transport);
}

main().catch((error) => {
  console.error("Failed to start Camunda MCP server:", error);
  process.exitCode = 1;
});
