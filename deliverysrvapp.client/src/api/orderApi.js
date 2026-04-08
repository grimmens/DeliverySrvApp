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

// Orders
export const getOrders = (params) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`${API}/orders${query}`);
};
export const getOrder = (id) => request(`${API}/orders/${id}`);
export const createOrder = (data) => request(`${API}/orders`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(data),
});
export const updateOrderStatus = (id, data) => request(`${API}/orders/${id}/status`, {
    method: 'PUT',
    headers: jsonHeaders,
    body: JSON.stringify(data),
});
export const assignOrder = (id, data) => request(`${API}/orders/${id}/assign`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(data),
});
export const unassignOrder = (id, assignmentId) => request(`${API}/orders/${id}/assign/${assignmentId}`, {
    method: 'DELETE',
});
export const addLineItemDiscount = (orderId, lineItemId, data) => request(`${API}/orders/${orderId}/items/${lineItemId}/discount`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(data),
});

// Order Statuses
export const getOrderStatuses = () => request(`${API}/orders/statuses`);
export const getStatusTransitions = (statusId) => request(`${API}/orders/statuses/${statusId}/transitions`);
