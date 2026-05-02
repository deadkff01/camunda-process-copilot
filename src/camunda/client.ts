export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type ProcessDefinition = {
  id: string;
  key: string;
  name: string;
  version: number;
  resourceName: string;
  bpmnProcessId: string;
  tenantId?: string;
  createdAt: string;
};

export type ProcessInstanceStatus = "ACTIVE" | "COMPLETED" | "CANCELED" | "FAILED";

export type ProcessInstance = {
  id: string;
  processDefinitionId: string;
  processDefinitionKey: string;
  bpmnProcessId: string;
  status: ProcessInstanceStatus;
  variables: Record<string, JsonValue>;
  startedAt: string;
  endedAt?: string;
  history: ProcessInstanceHistoryEvent[];
};

export type ProcessInstanceHistoryEvent = {
  timestamp: string;
  type: string;
  message: string;
};

export type Incident = {
  id: string;
  processInstanceId: string;
  processDefinitionId: string;
  errorType: string;
  message: string;
  createdAt: string;
  state: "ACTIVE" | "RESOLVED";
};

export type ListProcessInstancesFilter = {
  processDefinitionKey?: string;
  status?: ProcessInstanceStatus;
};

export type StartProcessInstanceInput = {
  processDefinitionKey: string;
  variables?: Record<string, JsonValue>;
};

export interface CamundaClient {
  listProcessDefinitions(): Promise<ProcessDefinition[]>;
  getProcessDefinition(idOrKey: string): Promise<ProcessDefinition | undefined>;
  startProcessInstance(input: StartProcessInstanceInput): Promise<ProcessInstance>;
  listProcessInstances(filter?: ListProcessInstancesFilter): Promise<ProcessInstance[]>;
  getProcessInstance(id: string): Promise<ProcessInstance | undefined>;
  listIncidents(): Promise<Incident[]>;
}
