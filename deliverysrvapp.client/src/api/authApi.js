const API = '/api';

async function request(url, options = {}) {
    const res = await fetch(url, {
        credentials: 'include',
        ...options,
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
    }
    if (res.status === 204) return null;
    return res.json();
}

const jsonHeaders = { 'Content-Type': 'application/json' };

// Auth
export const login = (email, password) => request(`${API}/auth/login`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ email, password }),
});
export const logout = () => request(`${API}/auth/logout`, { method: 'POST' });
export const getCurrentUser = () => request(`${API}/auth/me`);

// Users
export const getUsers = () => request(`${API}/users`);
export const getUser = (id) => request(`${API}/users/${id}`);
export const createUser = (data) => request(`${API}/users`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(data),
});
export const updateUser = (id, data) => request(`${API}/users/${id}`, {
    method: 'PUT',
    headers: jsonHeaders,
    body: JSON.stringify(data),
});
export const deleteUser = (id) => request(`${API}/users/${id}`, { method: 'DELETE' });
export const getRoles = () => request(`${API}/users/roles`);
