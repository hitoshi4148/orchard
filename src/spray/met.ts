export interface MetTimeseriesEntry {
  time: string;
  data: {
    instant: {
      details: {
        wind_speed?: number;
        wind_from_direction?: number;
        air_temperature?: number;
        cloud_area_fraction?: number;
        relative_humidity?: number;
      };
    };
    next_1_hours?: {
      details: {
        precipitation_amount?: number;
      };
    };
    next_6_hours?: {
      details: {
        precipitation_amount?: number;
      };
    };
  };
}

export interface MetResponse {
  properties: {
    timeseries: MetTimeseriesEntry[];
  };
}

const MET_TIMEOUT_MS = 12_000;

export async function fetchMet(lat: number, lon: number): Promise<MetResponse> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": "tool-portal/0.1 (contact: hitoshi.yoshinobu@gmail.com)",
      },
      signal: AbortSignal.timeout(MET_TIMEOUT_MS),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new Error("MET Norway が時間内に応答しませんでした");
    }
    throw error;
  }

  if (!response.ok) {
    throw new Error(`MET API error: ${response.status}`);
  }

  return response.json() as Promise<MetResponse>;
}
