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

function metTimeoutError(): Error {
  const error = new Error(
    "気象データの提供元が時間内に応答しませんでした。しばらくして再読み込みしてください。"
  );
  error.name = "TimeoutError";
  return error;
}

export async function fetchMet(lat: number, lon: number): Promise<MetResponse> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(metTimeoutError());
    }, MET_TIMEOUT_MS);
  });

  try {
    const response = await Promise.race([
      fetch(url, {
        headers: {
          "User-Agent": "tool-portal/0.1 (contact: hitoshi.yoshinobu@gmail.com)",
        },
        signal: controller.signal,
      }),
      timeout,
    ]);

    if (!response.ok) {
      throw new Error(`MET API error: ${response.status}`);
    }

    return (await response.json()) as MetResponse;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw metTimeoutError();
    }
    throw error;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
