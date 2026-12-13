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
  deleteImage(id) {
    return apiFetch(`/products/${id}/image`, {
      method: 'DELETE',
    });
  },
  uploadImage(id, file, onProgress) {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('image', file);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${BASE_URL}/products/${id}/image`);
      xhr.setRequestHeader('Accept', 'application/json');

      const authToken = getStoredToken();
      if (authToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
      }

      if (xhr.upload && typeof onProgress === 'function') {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        };
      }

      xhr.onload = () => {
        let data = null;
        try {
          data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          data = null;
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          const err = new Error(
            data?.message || `Upload failed with status ${xhr.status}`
          );
          err.status = xhr.status;
          err.data = data;
          reject(err);
        }
      };

      xhr.onerror = () => {
        const err = new Error('Network error while uploading image.');
        err.status = 0;
        reject(err);
      };

      xhr.send(formData);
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

export const paymentsApi = {
  config() {
    return apiFetch('/payments/config');
  },
  createKhqr(payload) {
    return apiFetch('/payments/khqr', {
      method: 'POST',
      body: payload,
    });
  },
  show(id) {
    return apiFetch(`/payments/${id}`);
  },
  check(id) {
    return apiFetch(`/payments/${id}/check`, {
      method: 'POST',
    });
  },
  cancel(id) {
    return apiFetch(`/payments/${id}/cancel`, {
      method: 'POST',
    });
  },
  sandboxConfirm(id) {
    return apiFetch(`/payments/${id}/sandbox-confirm`, {
      method: 'POST',
    });
  },
};

export const displayApi = {
  get() {
    return apiFetch('/customer-display', { method: 'GET', token: null });
  },
  update(payload) {
    return apiFetch('/customer-display', {
      method: 'PUT',
      body: payload,
    });
  },
  reset() {
    return apiFetch('/customer-display/reset', {
      method: 'POST',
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
