const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';

const TOKEN_STORAGE_KEY = 'roast_till_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}

/**
 * Reusable fetch wrapper for the Coffee Shop POS /api/v1 endpoints.
 */
export async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const authToken = token ?? getStoredToken();
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  login(email, password) {
    return apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password },
      token: null,
    });
  },
  me(token) {
    return apiFetch('/auth/me', { method: 'GET', token });
  },
  logout(token) {
    return apiFetch('/auth/logout', { method: 'POST', token });
  },
};

export const categoriesApi = {
  list({ withCounts = true } = {}) {
    const query = withCounts ? '?with_counts=1' : '';
    return apiFetch(`/categories${query}`);
  },
  create(payload) {
    return apiFetch('/categories', {
      method: 'POST',
      body: payload,
    });
  },
  update(id, payload) {
    return apiFetch(`/categories/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },
  remove(id) {
    return apiFetch(`/categories/${id}`, {
      method: 'DELETE',
    });
  },
};

export const productsApi = {
  list(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.categoryId) searchParams.set('category_id', String(params.categoryId));
    if (params.search) searchParams.set('search', params.search);
    if (params.activeOnly) searchParams.set('active_only', '1');
    if (params.lowStock) searchParams.set('low_stock', '1');

    const qs = searchParams.toString();
    return apiFetch(`/products${qs ? `?${qs}` : ''}`);
  },
  create(payload) {
    return apiFetch('/products', {
      method: 'POST',
      body: payload,
    });
  },
  update(id, payload) {
    return apiFetch(`/products/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },
  remove(id) {
    return apiFetch(`/products/${id}`, {
      method: 'DELETE',
    });
  },
};

export const ordersApi = {
  list(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.from) searchParams.set('from', params.from);
    if (params.to) searchParams.set('to', params.to);
    if (params.status) searchParams.set('status', params.status);
    if (params.paymentMethod) searchParams.set('payment_method', params.paymentMethod);
    if (params.search) searchParams.set('search', params.search);
    if (params.page) searchParams.set('page', String(params.page));
    if (params.perPage) searchParams.set('per_page', String(params.perPage));

    const qs = searchParams.toString();
    return apiFetch(`/orders${qs ? `?${qs}` : ''}`);
  },
  show(id) {
    return apiFetch(`/orders/${id}`);
  },
  create(payload) {
    return apiFetch('/orders', {
      method: 'POST',
      body: payload,
    });
  },
  voidOrder(id) {
    return apiFetch(`/orders/${id}/void`, {
      method: 'POST',
    });
  },
};

export const displayApi = {
  get() {
    return apiFetch('/display', { method: 'GET', token: null });
  },
  update(payload) {
    return apiFetch('/display', {
      method: 'PUT',
      body: payload,
    });
  },
};

export const reportsApi = {
  summary(date) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiFetch(`/reports/summary${qs}`);
  },
  topProducts(date) {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiFetch(`/reports/top-products${qs}`);
  },
};
