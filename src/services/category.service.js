import apiClient from '@/lib/apiClient';

const categoryService = {
  getAll(params = {}) {
    return apiClient.get('/categories', { params });
  },
  getById(id, params = {}) {
    return apiClient.get(`/categories/${id}`, { params });
  },
  create(payload) {
    return apiClient.post('/categories', payload);
  },
  update(id, payload) {
    return apiClient.put(`/categories/${id}`, payload);
  },
  remove(id) {
    return apiClient.delete(`/categories/${id}`);
  },
  getPublic(params = {}) {
    return apiClient.get('/categories/public', { params });
  },
};

export default categoryService;
