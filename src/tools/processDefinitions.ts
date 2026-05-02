import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { CamundaClient } from "../camunda/client.js";
import { jsonContent } from "./shared.js";

export function registerProcessDefinitionTools(server: McpServer, client: CamundaClient): void {
  server.tool(
    "list_process_definitions",
    "List available Camunda 8 process definitions.",
    {},
    async () => {
      const definitions = await client.listProcessDefinitions();
      return jsonContent({ processDefinitions: definitions });
    }
  );

  server.tool(
    "get_process_definition",
    "Get a Camunda 8 process definition by id, key, or BPMN process id.",
    {
      idOrKey: z
        .string()
        .min(1)
        .describe("Process definition id, business key, or BPMN process id.")
    },
    async ({ idOrKey }) => {
      const definition = await client.getProcessDefinition(idOrKey);

      if (!definition) {
        return jsonContent({
          error: "PROCESS_DEFINITION_NOT_FOUND",
          message: `No process definition found for '${idOrKey}'.`
        });
      }

      return jsonContent({ processDefinition: definition });
    }
  );
}
