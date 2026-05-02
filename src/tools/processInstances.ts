import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { CamundaClient } from "../camunda/client.js";
import { jsonContent, variablesSchema } from "./shared.js";

const processInstanceStatusSchema = z.enum(["ACTIVE", "COMPLETED", "CANCELED", "FAILED"]);

export function registerProcessInstanceTools(server: McpServer, client: CamundaClient): void {
  server.tool(
    "start_process_instance",
    "Start a mock Camunda 8 process instance by process definition key.",
    {
      processDefinitionKey: z
        .string()
        .min(1)
        .describe("Process definition key, id, or BPMN process id to start."),
      variables: variablesSchema
        .optional()
        .describe("JSON variables to pass to the new process instance.")
    },
    async ({ processDefinitionKey, variables }) => {
      try {
        const processInstance = await client.startProcessInstance({
          processDefinitionKey,
          variables
        });

        return jsonContent({ processInstance });
      } catch (error) {
        return jsonContent({
          error: "PROCESS_INSTANCE_START_FAILED",
          message: error instanceof Error ? error.message : "Unknown error."
        });
      }
    }
  );

  server.tool(
    "list_process_instances",
    "List mock Camunda 8 process instances, optionally filtered by definition key and status.",
    {
      processDefinitionKey: z
        .string()
        .min(1)
        .optional()
        .describe("Only include instances for this process definition key."),
      status: processInstanceStatusSchema
        .optional()
        .describe("Only include instances with this lifecycle status.")
    },
    async ({ processDefinitionKey, status }) => {
      const processInstances = await client.listProcessInstances({
        processDefinitionKey,
        status
      });

      return jsonContent({ processInstances });
    }
  );

  server.tool(
    "get_process_instance",
    "Get a mock Camunda 8 process instance with variables and simple history.",
    {
      id: z.string().min(1).describe("Process instance id.")
    },
    async ({ id }) => {
      const processInstance = await client.getProcessInstance(id);

      if (!processInstance) {
        return jsonContent({
          error: "PROCESS_INSTANCE_NOT_FOUND",
          message: `No process instance found for '${id}'.`
        });
      }

      return jsonContent({ processInstance });
    }
  );
}
