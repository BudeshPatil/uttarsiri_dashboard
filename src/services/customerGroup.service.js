import apiClient from '@/lib/apiClient';

const customerGroupService = {
  getAll(params = {}) {
    return apiClient.get('/customer-groups', { params });
  },

  getById(id) {
    return apiClient.get(`/customer-groups/${id}`);
  },

  create(payload) {
    return apiClient.post('/customer-groups', payload);
  },

  update(id, payload) {
    return apiClient.put(`/customer-groups/${id}`, payload);
  },

  remove(id) {
    return apiClient.delete(`/customer-groups/${id}`);
  },
};

export default customerGroupService;
