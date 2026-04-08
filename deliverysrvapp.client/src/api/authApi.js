import { request, API } from './apiClient';

// Auth
export const login = (email, password) => request(`${API}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
});
export const register = (data) => request(`${API}/auth/register`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const logout = () => request(`${API}/auth/logout`, { method: 'POST' });
export const getCurrentUser = () => request(`${API}/auth/me`);

// Users
export const getUsers = () => request(`${API}/users`);
export const getUser = (id) => request(`${API}/users/${id}`);
export const createUser = (data) => request(`${API}/users`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateUser = (id, data) => request(`${API}/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const deleteUser = (id) => request(`${API}/users/${id}`, { method: 'DELETE' });
export const getRoles = () => request(`${API}/users/roles`);
