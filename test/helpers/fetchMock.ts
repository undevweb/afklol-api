/** Aides des tests des services d'API de fournisseurs : `fetch` est remplacé, aucun fournisseur n'est appelé. */
const originalFetch = global.fetch;

/** Les réponses successives du fournisseur, dans l'ordre des appels : jeton, puis profil. */
export function respondWith(...bodies: Array<{ status?: number; body: unknown }>) {
  const fetchMock = jest.fn();

  for (const { status = 200, body } of bodies) {
    fetchMock.mockResolvedValueOnce({ ok: status < 300, status, json: () => Promise.resolve(body) });
  }

  global.fetch = fetchMock;

  return fetchMock;
}

export const callOf = (fetchMock: jest.Mock, index: number) => {
  const [url, init] = fetchMock.mock.calls[index] as [
    string,
    RequestInit & { body?: string; headers?: Record<string, string> },
  ];

  return { url, init, form: new URLSearchParams(init.body ?? '') };
};

export const restoreFetch = () => {
  global.fetch = originalFetch;
};
