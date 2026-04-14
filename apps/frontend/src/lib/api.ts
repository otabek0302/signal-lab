const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface ScenarioRun {
  id: string;
  type: string;
  status: string;
  duration: number | null;
  error: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export async function runScenario(data: {
  type: string;
  name?: string;
}): Promise<unknown> {
  const response = await fetch(`${API_URL}/api/scenarios/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json() as { message?: string; error?: string };
      message = body.message ?? body.error ?? message;
    } catch {
      // body was not JSON — keep the default message
    }
    throw new Error(message);
  }

  return response.json();
}

export async function getScenarioRuns(): Promise<ScenarioRun[]> {
  const response = await fetch(`${API_URL}/api/scenarios`);

  if (!response.ok) {
    let message = `Failed to fetch scenario runs (${response.status})`;
    try {
      const body = await response.json() as { message?: string; error?: string };
      message = body.message ?? body.error ?? message;
    } catch {
      // body was not JSON — keep the default message
    }
    throw new Error(message);
  }

  return response.json() as Promise<ScenarioRun[]>;
}
