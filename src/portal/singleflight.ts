export interface BufferedResponse {
  status: number;
  body: ArrayBuffer;
  headers: [string, string][];
}

const flights = new Map<string, Promise<BufferedResponse>>();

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

/**
 * 同一 isolate の同時リクエストで上流を 1 回だけ実行し、
 * 呼び出しごとに独立した Response を返す。
 * Cache API のロックは使わない。リーダーが CPU 上限で殺されると
 * finally が走らず、待ちが次のリクエストまで残るため。
 */
export function singleflight(
  key: string,
  run: () => Promise<Response>
): Promise<Response> {
  const existing = flights.get(key);
  if (existing) {
    return existing.then(materializeResponse);
  }

  const pending = run()
    .then(bufferResponse)
    .finally(() => {
      flights.delete(key);
    });
  flights.set(key, pending);
  return pending.then(materializeResponse);
}
