# Camunda Process Copilot

Mockable Camunda 8 MCP server for process discovery, process instance operations, and incident diagnosis.

This first version uses an in-memory Camunda client by default. It is useful for validating MCP tool contracts locally before wiring the server to real Camunda 8 APIs, OAuth, or Zeebe clients.

## Requirements

- Node.js 20+
- npm

## Install

```bash
npm install
```

## Run

For local development:

```bash
npm run dev
```

For a compiled build:

```bash
npm run build
npm start
```

## Deploy BPMN to Camunda 8

Deploy the Sao Paulo weather process:

```bash
CAMUNDA_REST_ADDRESS="https://your-cluster.example.com" \
CAMUNDA_CLIENT_ID="..." \
CAMUNDA_CLIENT_SECRET="..." \
CAMUNDA_OAUTH_URL="https://login.cloud.camunda.io/oauth/token" \
CAMUNDA_TOKEN_AUDIENCE="zeebe.camunda.io" \
npm run deploy
```

The deploy script uploads `processes/weather-temperature.bpmn` to
`POST ${CAMUNDA_REST_ADDRESS}/v2/deployments`. If your deployment endpoint is
different, set `CAMUNDA_DEPLOYMENT_URL` to the full URL.

For local/self-managed clusters without auth, only `CAMUNDA_REST_ADDRESS` is
required. For Basic Auth, set `CAMUNDA_BASIC_AUTH_USERNAME` and
`CAMUNDA_BASIC_AUTH_PASSWORD`.

## MCP Client Configuration

After building, configure an MCP client to launch the server over stdio:

```json
{
  "mcpServers": {
    "camunda-process-copilot": {
      "command": "node",
      "args": ["/absolute/path/to/camunda-process-copilot/dist/index.js"]
    }
  }
}
```

During development, you can point the command at `npx` and run the TypeScript entrypoint:

```json
{
  "mcpServers": {
    "camunda-process-copilot": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/camunda-process-copilot/src/index.ts"]
    }
  }
}
```

## Tools

- `list_process_definitions`: lists available mock Camunda 8 process definitions.
- `get_process_definition`: gets a definition by id, key, or BPMN process id.
- `start_process_instance`: starts a mock process instance with optional variables.
- `list_process_instances`: lists mock process instances with optional filters.
- `get_process_instance`: gets status, variables, and simple history for an instance.
- `list_incidents`: lists mock incidents.

## Example Tool Inputs

Start a weather temperature lookup for Sao Paulo:

```json
{
  "processDefinitionKey": "weather-temperature"
}
```

The mock process calls Open-Meteo and completes with variables such as `temperatureCelsius`,
`temperatureUnit`, `observedAt`, and `weatherSource`.

Start an invoice approval process:

```json
{
  "processDefinitionKey": "invoice-approval",
  "variables": {
    "invoiceId": "INV-2026-001",
    "amount": 199.9,
    "approver": "finance-team"
  }
}
```

Filter process instances:

```json
{
  "processDefinitionKey": "invoice-approval",
  "status": "ACTIVE"
}
```

## Next Steps

The Camunda integration point is `src/camunda/client.ts`. A real Camunda 8 adapter can implement the same `CamundaClient` interface and replace `MockCamundaClient` in `src/index.ts`.