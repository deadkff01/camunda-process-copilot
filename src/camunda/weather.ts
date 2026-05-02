export type SaoPauloTemperature = {
  temperatureCelsius: number;
  unit: string;
  observedAt: string;
  source: string;
};

type OpenMeteoCurrentWeather = {
  current?: {
    time?: string;
    temperature_2m?: number;
  };
  current_units?: {
    temperature_2m?: string;
  };
};

const SAO_PAULO_FORECAST_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=-23.5505&longitude=-46.6333&current=temperature_2m&timezone=America%2FSao_Paulo";

export async function fetchSaoPauloTemperature(): Promise<SaoPauloTemperature> {
  const response = await fetch(SAO_PAULO_FORECAST_URL);

  if (!response.ok) {
    throw new Error(`Weather API request failed with status ${response.status}.`);
  }

  const data = (await response.json()) as OpenMeteoCurrentWeather;
  const temperature = data.current?.temperature_2m;

  if (typeof temperature !== "number") {
    throw new Error("Weather API response did not include current temperature.");
  }

  return {
    temperatureCelsius: temperature,
    unit: data.current_units?.temperature_2m ?? "C",
    observedAt: data.current?.time ?? new Date().toISOString(),
    source: "Open-Meteo"
  };
}
