export async function submitMessage(endpoint, data) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
      signal: AbortSignal.timeout(15000)
    });
    if (response.status === 429) return 'Too many messages. Please try again later.';
    if (!response.ok) return 'Couldn’t send. Please try again or email me directly.';
    const result = await response.json();
    if (result.ok === true) return null;
  } catch {
    // A lost response can leave the delivery state unknown. Never retry automatically.
  }
  return 'Couldn’t confirm sending. Your draft is still here.';
}
