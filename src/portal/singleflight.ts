export interface BufferedResponse {
  status: number;
  body: ArrayBuffer;
  headers: [string, string][];
}

const FLIGHT_JOIN_MS = 13_000;

type Flight = {
  id: number;
  startedAt: number;
  promise: Promise<BufferedResponse>;
};

const flights = new Map<string, Flight>();
let flightSeq = 0;

function flightTimeoutError(): Error {
  const error = new Error(
    "気象データの提供元が時間内に応答しませんでした。しばらくして再読み込みしてください。"
  );
  error.name = "TimeoutError";
  return error;
}

function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  if (ms <= 0) return Promise.reject(flightTimeoutError());
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(flightTimeoutError()), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

async function bufferResponse(response: Response): Promise<BufferedResponse> {
  return {
    status: response.status,
    body: await response.arrayBuffer(),
    headers: [...response.headers.entries()],
  };
}

export function materializeResponse(buffered: BufferedResponse): Response {
  return new Response(buffered.body.slice(0), {
    status: buffered.status,
    headers: buffered.headers,
  });
}

function startFlight(
  key: string,
  run: () => Promise<Response>,
  joinMs: number
): Promise<Response> {
  const id = ++flightSeq;
  const promise = run()
    .then(bufferResponse)
    .finally(() => {
      const current = flights.get(key);
      if (current?.id === id) flights.delete(key);
    });
  flights.set(key, { id, startedAt: Date.now(), promise });
  return withDeadline(promise, joinMs).then(materializeResponse);
}

/**
 * 同一 isolate の同時リクエストで上流を 1 回だけ実行し、
 * 呼び出しごとに独立した Response を返す。
 * リーダーが CPU 上限で殺されると finally が走らず Map に残る。
 * 待ち側は自分の制限時間で諦め、期限を過ぎた飛行は引き継がずに新しい実行を始める。
 */
export function singleflight(
  key: string,
  run: () => Promise<Response>,
  options?: { joinMs?: number }
): Promise<Response> {
  const joinMs = options?.joinMs ?? FLIGHT_JOIN_MS;
  const existing = flights.get(key);
  if (!existing) {
    return startFlight(key, run, joinMs);
  }

  const remaining = joinMs - (Date.now() - existing.startedAt);
  if (remaining <= 0) {
    return startFlight(key, run, joinMs);
  }

  return withDeadline(existing.promise, remaining)
    .then(materializeResponse)
    .catch((error: unknown) => {
      if (!(error instanceof Error) || error.name !== "TimeoutError") {
        throw error;
      }
      const current = flights.get(key);
      if (
        current &&
        current.id !== existing.id &&
        Date.now() - current.startedAt < joinMs
      ) {
        const left = joinMs - (Date.now() - current.startedAt);
        return withDeadline(current.promise, left).then(materializeResponse);
      }
      return startFlight(key, run, joinMs);
    });
}
