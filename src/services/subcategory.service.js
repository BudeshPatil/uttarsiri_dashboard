import apiClient from '@/lib/apiClient';

const subcategoryService = {
  getAll(params = {}) {
    return apiClient.get('/subcategories', { params });
  },
  getById(id, params = {}) {
    return apiClient.get(`/subcategories/${id}`, { params });
  },
  create(payload) {
    return apiClient.post('/subcategories', payload);
  },
  update(id, payload) {
    return apiClient.put(`/subcategories/${id}`, payload);
  },
  remove(id) {
    return apiClient.delete(`/subcategories/${id}`);
  },
};

export default subcategoryService;
