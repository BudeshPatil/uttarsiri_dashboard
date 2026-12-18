import apiClient from '@/lib/apiClient';

const couponService = {
  getAll(params = {}) {
    return apiClient.get('/coupons', { params });
  },

  getById(id) {
    return apiClient.get(`/coupons/${id}`);
  },

  create(payload) {
    return apiClient.post('/coupons', payload);
  },

  update(id, payload) {
    return apiClient.put(`/coupons/${id}`, payload);
  },

  remove(id) {
    return apiClient.delete(`/coupons/${id}`);
  },
};

export default couponService;
