import apiClient from '@/lib/apiClient';

const customerService = {
  getAll(params = {}) {
    return apiClient.get('/customers', { params });
  },

  getById(id) {
    return apiClient.get(`/customers/${id}`);
  },

  create(payload) {
    return apiClient.post('/customers', payload);
  },

  update(id, payload) {
    return apiClient.put(`/customers/${id}`, payload);
  },

  remove(id) {
    return apiClient.delete(`/customers/${id}`);
  },
};

export default customerService;
