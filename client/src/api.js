// Access token lives in memory only (never localStorage), which limits XSS exposure.
// The long-lived refresh token is an httpOnly cookie managed by the server.
let accessToken = null;
let refreshPromise = null;
let onAuthLost = () => {};

export const setAccessToken = (token) => {
  accessToken = token;
};
export const setAuthLostHandler = (fn) => {
  onAuthLost = fn;
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// One shared in-flight refresh: concurrent callers (or React StrictMode's double
// effect) reuse the same request, which matters because refresh tokens rotate.
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) throw new ApiError('Session expired', res.status);
        const data = await res.json();
        accessToken = data.accessToken;
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const send = () =>
    fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  let res = await send();

  if (res.status === 401 && auth) {
    try {
      await refreshSession();
      res = await send();
    } catch {
      accessToken = null;
      onAuthLost();
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new ApiError(data?.error || 'Request failed', res.status);
  return data;
}
