const BASE_URL = '/api';
const TOKEN_KEY = 'student_api_token';
const USER_KEY = 'student_api_user';

let inflightRefresh = null;

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function redirectToLogin() {
  clearAuthSession();
  if (window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
}

async function parseResponseBody(res) {
  if (res.status === 204) {
    return { success: true };
  }
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: text };
  }
}

export async function refreshToken() {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    const currentToken = getToken();
    if (!currentToken) {
      throw new Error('No token available to refresh.');
    }

    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentToken}`,
      },
    });

    const data = await parseResponseBody(res);
    if (!res.ok || !data.token) {
      throw new Error(data.message || 'Session expired. Please log in again.');
    }

    setAuthSession(data.token, data.user);
    return data;
  })();

  try {
    return await inflightRefresh;
  } finally {
    inflightRefresh = null;
  }
}

async function request(endpoint, options = {}, { auth = true, retryOn401 = true } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && auth && retryOn401) {
    try {
      await refreshToken();
      return await request(endpoint, options, { auth: true, retryOn401: false });
    } catch {
      redirectToLogin();
      throw new Error('Session expired. Redirecting to login...');
    }
  }

  const data = await parseResponseBody(res);

  if (!res.ok) {
    const error = new Error(data.message || `Request failed (${res.status})`);
    error.status = res.status;
    error.errors = data.errors || [];
    throw error;
  }

  return data;
}

// Auth endpoints
export async function loginUser(credentials) {
  const data = await request(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(credentials),
    },
    { auth: false, retryOn401: false }
  );
  setAuthSession(data.token, data.user);
  return data;
}

export async function registerUser(userData) {
  const data = await request(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(userData),
    },
    { auth: false, retryOn401: false }
  );
  setAuthSession(data.token, data.user);
  return data;
}

// Student endpoints
export async function getAllStudents(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.page !== undefined) searchParams.set('page', String(params.page));
  if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params.search) searchParams.set('search', params.search.trim());
  if (params.sort) searchParams.set('sort', params.sort);

  const qs = searchParams.toString();
  return request(`/students${qs ? `?${qs}` : ''}`, { method: 'GET' }, { auth: true });
}

export async function getStudent(id) {
  return request(`/students/${id}`, { method: 'GET' }, { auth: true });
}

export async function createStudent(studentData) {
  const hasToken = Boolean(getToken());
  return request(
    '/students',
    {
      method: 'POST',
      body: JSON.stringify(studentData),
    },
    { auth: hasToken, retryOn401: false }
  );
}

export async function updateStudent(id, studentData) {
  return request(
    `/students/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(studentData),
    },
    { auth: true }
  );
}

export async function patchStudent(id, partialData) {
  return request(
    `/students/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(partialData),
    },
    { auth: true }
  );
}

export async function deleteStudent(id) {
  return request(
    `/students/${id}`,
    {
      method: 'DELETE',
    },
    { auth: true }
  );
}
