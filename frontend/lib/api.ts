import type { Health, PatientPayload, PredictionResult } from './types';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface ValidationDetail {
  loc?: (string | number)[];
  msg?: string;
}

function describeError(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return (detail as ValidationDetail[])
      .map((d) => `${(d.loc ?? []).slice(1).join('.') || 'input'}: ${d.msg ?? 'invalid value'}`)
      .join('; ');
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'The prediction service is unavailable. Please try again shortly.';
  }
  return `Request failed (HTTP ${status}).`;
}

export async function requestPrediction(
  payload: PatientPayload,
  signal?: AbortSignal
): Promise<PredictionResult> {
  let res: Response;
  try {
    res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the prediction service. Check your connection.', 0);
  }

  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(describeError(res.status, body), res.status);
  }
  return (await res.json()) as PredictionResult;
}

/** Returns null when the service cannot be reached. */
export async function fetchHealth(): Promise<Health | null> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as Health;
  } catch {
    return null;
  }
}
