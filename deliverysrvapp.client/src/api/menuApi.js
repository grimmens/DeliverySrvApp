import { request, API } from './apiClient';

// Menu Items
export const getMenuItems = () => request(`${API}/menuitems`);
export const getMenuItem = (id) => request(`${API}/menuitems/${id}`);
export const createMenuItem = (data) => request(`${API}/menuitems`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateMenuItem = (id, data) => request(`${API}/menuitems/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const deleteMenuItem = (id) => request(`${API}/menuitems/${id}`, { method: 'DELETE' });

// Toppings
export const getToppings = () => request(`${API}/toppings`);
export const createTopping = (data) => request(`${API}/toppings`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateTopping = (id, data) => request(`${API}/toppings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const deleteTopping = (id) => request(`${API}/toppings/${id}`, { method: 'DELETE' });

// Sides
export const getSides = () => request(`${API}/sides`);
export const createSide = (data) => request(`${API}/sides`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateSide = (id, data) => request(`${API}/sides/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const deleteSide = (id) => request(`${API}/sides/${id}`, { method: 'DELETE' });

// Allergens
export const getAllergens = () => request(`${API}/allergens`);
export const createAllergen = (data) => request(`${API}/allergens`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateAllergen = (id, data) => request(`${API}/allergens/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const deleteAllergen = (id) => request(`${API}/allergens/${id}`, { method: 'DELETE' });
