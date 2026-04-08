const API = '/api';

export async function request(url, options = {}) {
    const method = options.method || 'GET';
    const headers = { ...options.headers };

    if ((method === 'POST' || method === 'PUT') && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
    });

    if (res.status === 401) {
        window.location.href = '/login';
        throw new Error('Unauthorized');
    }

    if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
    }

    if (res.status === 204) return null;
    return res.json();
}

export { API };
