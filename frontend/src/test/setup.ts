import '@testing-library/jest-dom/vitest';

globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
  const url = String(input);
  if (url.includes('/api/schemes')) {
    return new Response(JSON.stringify({ success: true, data: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ success: false, error: { message: 'Not mocked' } }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' },
  });
}) as typeof fetch;
