import apiClient from '@/lib/apiClient';

const cartService = {
  /** Admin overview of active storefront carts. */
  getAll(params = {}) {
    return apiClient.get('/admin/carts', { params });
  },

  getById(id) {
    return apiClient.get(`/admin/carts/${id}`);
  },
};

export default cartService;
