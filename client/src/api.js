const SESSION_KEY = 'sweety-session';
export const SESSION_EXPIRED = 'sweety-session-expired';

// The session is { token, user }, or null when logged out.
export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

function createError(message, { status, field } = {}) {
  return Object.assign(new Error(message), { status, field });
}

// Calls the server and returns the response data. Throws an Error with a
// message that can be shown to the user, plus .status and .field.
export async function api(path, { method = 'GET', body } = {}) {
  const token = loadSession()?.token;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: JSON.stringify(body) });
  } catch {
    throw createError('Could not reach the server. Please try again.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  // AuthContext listens for this and logs the user out.
  if (response.status === 401 && token) window.dispatchEvent(new Event(SESSION_EXPIRED));

  // With no error body, the reply came from the proxy and not from our server.
  throw createError(data?.error?.message ?? 'Could not reach the server. Please try again.', {
    status: response.status,
    field: data?.error?.field,
  });
}
