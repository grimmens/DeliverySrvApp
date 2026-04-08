import { request, API } from './apiClient';

// Orders
export const getOrders = (params) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`${API}/orders${query}`);
};
export const getOrder = (id) => request(`${API}/orders/${id}`);
export const createOrder = (data) => request(`${API}/orders`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateOrderStatus = (id, data) => request(`${API}/orders/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const assignOrder = (id, data) => request(`${API}/orders/${id}/assign`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const unassignOrder = (id, assignmentId) => request(`${API}/orders/${id}/assign/${assignmentId}`, {
    method: 'DELETE',
});
export const addLineItemDiscount = (orderId, lineItemId, data) => request(`${API}/orders/${orderId}/items/${lineItemId}/discount`, {
    method: 'POST',
    body: JSON.stringify(data),
});
export const updateOrder = (id, data) => request(`${API}/orders/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
});
export const deleteOrder = (id) => request(`${API}/orders/${id}`, {
    method: 'DELETE',
});
export const getOrderHistory = (id) => request(`${API}/orders/${id}/history`);

// Order Statuses
export const getOrderStatuses = () => request(`${API}/orders/statuses`);
export const getStatusTransitions = (statusId) => request(`${API}/orders/statuses/${statusId}/transitions`);
