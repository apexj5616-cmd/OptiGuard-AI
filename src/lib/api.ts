export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const rawText = await res.text();
  const contentType = res.headers.get('content-type') || '';

  let parsed: (T & { error?: string }) | null = null;
  if (contentType.includes('application/json') || rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  const trimmedLower = rawText.trim().toLowerCase();
  const isHtml =
    trimmedLower.startsWith('<!doctype') ||
    trimmedLower.startsWith('<html') ||
    contentType.includes('text/html');

  if (!res.ok) {
    if (parsed && parsed.error) {
      throw new Error(parsed.error);
    }
    if (isHtml) {
      throw new Error('The API server is warming up or unreachable. Please wait a moment and try again.');
    }
    throw new Error(`Request failed with status ${res.status}`);
  }

  if (!parsed) {
    if (isHtml) {
      throw new Error('The API server is warming up or temporarily unavailable. Please wait a moment and try again.');
    }
    throw new Error('The API server returned an unexpected response format. Please refresh and try again.');
  }

  return parsed;
}
