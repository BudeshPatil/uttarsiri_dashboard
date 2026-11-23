import apiClient from '@/lib/apiClient';

const inventoryService = {
  getAll(params = {}) {
    return apiClient.get('/inventory', { params });
  },
  getLowStock(params = {}) {
    return apiClient.get('/inventory/low-stock', { params });
  },
  getByVariantId(variantId, params = {}) {
    return apiClient.get(`/inventory/${variantId}`, { params });
  },
  update(variantId, payload) {
    return apiClient.put(`/inventory/${variantId}`, payload);
  },
};

export default inventoryService;
