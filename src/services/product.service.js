import apiClient from '@/lib/apiClient';

const productService = {
  getAll(params = {}) {
    return apiClient.get('/products', { params });
  },
  getById(id, params = {}) {
    return apiClient.get(`/products/${id}`, { params });
  },
  create(payload) {
    return apiClient.post('/products', payload);
  },
  update(id, payload) {
    return apiClient.put(`/products/${id}`, payload);
  },
  remove(id) {
    return apiClient.delete(`/products/${id}`);
  },
  search(params = {}) {
    return apiClient.get('/products/search', { params });
  },
  getVariants(productId) {
    return apiClient.get(`/products/${productId}/variants`);
  },
  createVariant(productId, payload) {
    return apiClient.post(`/products/${productId}/variants`, payload);
  },
  updateVariant(productId, variantId, payload) {
    return apiClient.put(`/products/${productId}/variants/${variantId}`, payload);
  },
  removeVariant(productId, variantId) {
    return apiClient.delete(`/products/${productId}/variants/${variantId}`);
  },
};

export default productService;
