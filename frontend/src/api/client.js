const API_BASE = '/api';

function getHeaders(includeAuth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (includeAuth) {
    const token = localStorage.getItem('token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function throwApiError(res, data) {
  const msg = data.message || data.error || res.statusText;
  const err = new Error(msg);
  err.status = res.status;
  throw err;
}

export async function createRequest(body) {
  const res = await fetch(`${API_BASE}/requests`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}

export async function login(login, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ login, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}

export async function listRequests(params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/requests${q ? `?${q}` : ''}`, {
    headers: getHeaders(true),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}

export async function assignRequest(id, masterId) {
  const res = await fetch(`${API_BASE}/requests/${id}/assign`, {
    method: 'PATCH',
    headers: getHeaders(true),
    body: JSON.stringify({ masterId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}

export async function cancelRequest(id) {
  const res = await fetch(`${API_BASE}/requests/${id}/cancel`, {
    method: 'PATCH',
    headers: getHeaders(true),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}

export async function takeRequest(id) {
  const res = await fetch(`${API_BASE}/requests/${id}/take`, {
    method: 'PATCH',
    headers: getHeaders(true),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}

export async function doneRequest(id) {
  const res = await fetch(`${API_BASE}/requests/${id}/done`, {
    method: 'PATCH',
    headers: getHeaders(true),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throwApiError(res, data);
  return data;
}
