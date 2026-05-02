import type {
  CamundaClient,
  Incident,
  JsonValue,
  ListProcessInstancesFilter,
  ProcessDefinition,
  ProcessInstance,
  StartProcessInstanceInput
} from "./client.js";
import { fetchSaoPauloTemperature } from "./weather.js";

const now = new Date("2026-05-01T12:00:00.000Z").toISOString();

export class MockCamundaClient implements CamundaClient {
  private readonly processDefinitions: ProcessDefinition[] = [
    {
      id: "process-definition-invoice-approval-v3",
      key: "invoice-approval",
      name: "Invoice Approval",
      version: 3,
      resourceName: "invoice-approval.bpmn",
      bpmnProcessId: "invoiceApproval",
      tenantId: "default",
      createdAt: now
    },
    {
      id: "process-definition-customer-onboarding-v1",
      key: "customer-onboarding",
      name: "Customer Onboarding",
      version: 1,
      resourceName: "customer-onboarding.bpmn",
      bpmnProcessId: "customerOnboarding",
      tenantId: "default",
      createdAt: now
    },
    {
      id: "process-definition-weather-temperature-v1",
      key: "weather-temperature",
      name: "Weather Temperature Lookup",
      version: 1,
      resourceName: "weather-temperature.bpmn",
      bpmnProcessId: "weatherTemperatureLookup",
      tenantId: "default",
      createdAt: now
    }
  ];

  private readonly processInstances = new Map<string, ProcessInstance>([
    [
      "instance-invoice-approval-1001",
      {
        id: "instance-invoice-approval-1001",
        processDefinitionId: "process-definition-invoice-approval-v3",
        processDefinitionKey: "invoice-approval",
        bpmnProcessId: "invoiceApproval",
        status: "ACTIVE",
        variables: {
          invoiceId: "INV-1001",
          amount: 1240.5,
          approver: "finance-team"
        },
        startedAt: now,
        history: [
          {
            timestamp: now,
            type: "PROCESS_INSTANCE_STARTED",
            message: "Mock instance started for invoice approval."
          },
          {
            timestamp: now,
            type: "USER_TASK_CREATED",
            message: "Approve invoice task is waiting for finance-team."
          }
        ]
      }
    ]
  ]);

  private readonly incidents: Incident[] = [
    {
      id: "incident-payment-service-timeout",
      processInstanceId: "instance-invoice-approval-1001",
      processDefinitionId: "process-definition-invoice-approval-v3",
      errorType: "JOB_NO_RETRIES",
      message: "Payment service timed out while validating invoice INV-1001.",
      createdAt: now,
      state: "ACTIVE"
    }
  ];

  async listProcessDefinitions(): Promise<ProcessDefinition[]> {
    return this.processDefinitions;
  }

  async getProcessDefinition(idOrKey: string): Promise<ProcessDefinition | undefined> {
    return this.processDefinitions.find(
      (definition) =>
        definition.id === idOrKey ||
        definition.key === idOrKey ||
        definition.bpmnProcessId === idOrKey
    );
  }

  async startProcessInstance(input: StartProcessInstanceInput): Promise<ProcessInstance> {
    const definition = await this.getProcessDefinition(input.processDefinitionKey);

    if (!definition) {
      throw new Error(`Process definition not found: ${input.processDefinitionKey}`);
    }

    const id = `instance-${definition.key}-${Date.now()}`;
    const startedAt = new Date().toISOString();
    const variables = input.variables ?? {};

    const instance: ProcessInstance = {
      id,
      processDefinitionId: definition.id,
      processDefinitionKey: definition.key,
      bpmnProcessId: definition.bpmnProcessId,
      status: "ACTIVE",
      variables: cloneJsonObject(variables),
      startedAt,
      history: [
        {
          timestamp: startedAt,
          type: "PROCESS_INSTANCE_STARTED",
          message: `Mock instance started for ${definition.name}.`
        }
      ]
    };

    if (definition.key === "weather-temperature") {
      return this.completeWeatherTemperatureInstance(instance);
    }

    this.processInstances.set(id, instance);
    return instance;
  }

  async listProcessInstances(filter: ListProcessInstancesFilter = {}): Promise<ProcessInstance[]> {
    return [...this.processInstances.values()].filter((instance) => {
      if (
        filter.processDefinitionKey &&
        instance.processDefinitionKey !== filter.processDefinitionKey
      ) {
        return false;
      }

      if (filter.status && instance.status !== filter.status) {
        return false;
      }

      return true;
    });
  }

  async getProcessInstance(id: string): Promise<ProcessInstance | undefined> {
    return this.processInstances.get(id);
  }

  async listIncidents(): Promise<Incident[]> {
    return this.incidents;
  }

  private async completeWeatherTemperatureInstance(instance: ProcessInstance): Promise<ProcessInstance> {
    const completedAt = new Date().toISOString();

    try {
      const weather = await fetchSaoPauloTemperature();
      const completedInstance: ProcessInstance = {
        ...instance,
        status: "COMPLETED",
        endedAt: completedAt,
        variables: {
          ...instance.variables,
          city: "Sao Paulo",
          latitude: -23.5505,
          longitude: -46.6333,
          temperatureCelsius: weather.temperatureCelsius,
          temperatureUnit: weather.unit,
          observedAt: weather.observedAt,
          weatherSource: weather.source
        },
        history: [
          ...instance.history,
          {
            timestamp: completedAt,
            type: "SERVICE_TASK_COMPLETED",
            message: `Fetched Sao Paulo temperature: ${weather.temperatureCelsius}${weather.unit}.`
          },
          {
            timestamp: completedAt,
            type: "PROCESS_INSTANCE_COMPLETED",
            message: "Weather temperature lookup completed."
          }
        ]
      };

      this.processInstances.set(completedInstance.id, completedInstance);
      return completedInstance;
    } catch (error) {
      const failedInstance: ProcessInstance = {
        ...instance,
        status: "FAILED",
        endedAt: completedAt,
        variables: {
          ...instance.variables,
          city: "Sao Paulo",
          weatherError: error instanceof Error ? error.message : "Unknown weather API error."
        },
        history: [
          ...instance.history,
          {
            timestamp: completedAt,
            type: "SERVICE_TASK_FAILED",
            message: error instanceof Error ? error.message : "Unknown weather API error."
          }
        ]
      };

      this.processInstances.set(failedInstance.id, failedInstance);
      return failedInstance;
    }
  }
}

function cloneJsonObject(value: Record<string, JsonValue>): Record<string, JsonValue> {
  return JSON.parse(JSON.stringify(value)) as Record<string, JsonValue>;
}
