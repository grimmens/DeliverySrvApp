const API = '/api';

async function request(url, options = {}) {
    const res = await fetch(url, options);
    if (!res.ok) {
        const text = await res.text();
        throw new Error(text || res.statusText);
    }
    if (res.status === 204) return null;
    return res.json();
}

// Menu Items
export const getMenuItems = () => request(`${API}/menuitems`);
export const getMenuItem = (id) => request(`${API}/menuitems/${id}`);
export const createMenuItem = (data) => request(`${API}/menuitems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
});
export const updateMenuItem = (id, data) => request(`${API}/menuitems/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
});
export const deleteMenuItem = (id) => request(`${API}/menuitems/${id}`, { method: 'DELETE' });

// Toppings
export const getToppings = () => request(`${API}/toppings`);
export const createTopping = (data) => request(`${API}/toppings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
});
export const updateTopping = (id, data) => request(`${API}/toppings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
});
export const deleteTopping = (id) => request(`${API}/toppings/${id}`, { method: 'DELETE' });
