import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";

const DEFAULT_BPMN_PATH = "processes/weather-temperature.bpmn";

async function main(): Promise<void> {
  const bpmnPath = resolve(process.argv[2] ?? DEFAULT_BPMN_PATH);
  const deploymentUrl = getDeploymentUrl();
  const authorization = await getAuthorizationHeader();
  const bpmnContent = await readFile(bpmnPath, "utf8");

  const formData = new FormData();
  formData.append(
    "resources",
    new Blob([bpmnContent], { type: "application/xml" }),
    basename(bpmnPath)
  );

  const headers: HeadersInit = {
    Accept: "application/json"
  };

  if (authorization) {
    headers.Authorization = authorization;
  }

  const response = await fetch(deploymentUrl, {
    method: "POST",
    headers,
    body: formData
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Deployment failed with status ${response.status}: ${responseText || response.statusText}`
    );
  }

  console.log(`Deployed ${bpmnPath}`);
  console.log(formatJsonResponse(responseText));
}

function getDeploymentUrl(): string {
  const explicitUrl = process.env.CAMUNDA_DEPLOYMENT_URL;

  if (explicitUrl) {
    return explicitUrl;
  }

  const restAddress =
    process.env.CAMUNDA_REST_ADDRESS ??
    process.env.ZEEBE_REST_ADDRESS ??
    process.env.CAMUNDA_API_URL;

  if (!restAddress) {
    throw new Error(
      "Set CAMUNDA_REST_ADDRESS or CAMUNDA_DEPLOYMENT_URL before running deploy."
    );
  }

  const normalizedAddress = restAddress.replace(/\/+$/, "");

  if (normalizedAddress.endsWith("/deployments")) {
    return normalizedAddress;
  }

  if (normalizedAddress.endsWith("/v2")) {
    return `${normalizedAddress}/deployments`;
  }

  return `${normalizedAddress}/v2/deployments`;
}

async function getAuthorizationHeader(): Promise<string | undefined> {
  const bearerToken = process.env.CAMUNDA_OAUTH_TOKEN ?? process.env.CAMUNDA_ACCESS_TOKEN;

  if (bearerToken) {
    return `Bearer ${bearerToken}`;
  }

  const basicUsername = process.env.CAMUNDA_BASIC_AUTH_USERNAME;
  const basicPassword = process.env.CAMUNDA_BASIC_AUTH_PASSWORD;

  if (basicUsername && basicPassword) {
    const credentials = Buffer.from(`${basicUsername}:${basicPassword}`).toString("base64");
    return `Basic ${credentials}`;
  }

  const clientId = process.env.CAMUNDA_CLIENT_ID ?? process.env.ZEEBE_CLIENT_ID;
  const clientSecret = process.env.CAMUNDA_CLIENT_SECRET ?? process.env.ZEEBE_CLIENT_SECRET;
  const oauthUrl =
    process.env.CAMUNDA_OAUTH_URL ??
    process.env.ZEEBE_AUTHORIZATION_SERVER_URL ??
    process.env.CAMUNDA_AUTH_URL;

  if (!clientId && !clientSecret && !oauthUrl) {
    return undefined;
  }

  if (!clientId || !clientSecret || !oauthUrl) {
    throw new Error(
      "OAuth deploy needs CAMUNDA_CLIENT_ID, CAMUNDA_CLIENT_SECRET, and CAMUNDA_OAUTH_URL."
    );
  }

  const body = new URLSearchParams({
    grant_type: process.env.CAMUNDA_OAUTH_GRANT_TYPE ?? "client_credentials",
    client_id: clientId,
    client_secret: clientSecret
  });
  const audience = process.env.CAMUNDA_TOKEN_AUDIENCE ?? process.env.ZEEBE_TOKEN_AUDIENCE;
  const scope = process.env.CAMUNDA_OAUTH_SCOPE ?? process.env.ZEEBE_TOKEN_SCOPE;

  if (audience) {
    body.set("audience", audience);
  }

  if (scope) {
    body.set("scope", scope);
  }

  const response = await fetch(oauthUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json"
    },
    body
  });
  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `OAuth token request failed with status ${response.status}: ${
        responseText || response.statusText
      }`
    );
  }

  const tokenResponse = JSON.parse(responseText) as { access_token?: unknown };

  if (typeof tokenResponse.access_token !== "string") {
    throw new Error("OAuth response did not include an access_token.");
  }

  return `Bearer ${tokenResponse.access_token}`;
}

function formatJsonResponse(responseText: string): string {
  if (!responseText) {
    return "{}";
  }

  try {
    return JSON.stringify(JSON.parse(responseText), null, 2);
  } catch {
    return responseText;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
