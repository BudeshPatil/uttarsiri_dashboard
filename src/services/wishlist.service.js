import apiClient from '@/lib/apiClient';

const wishlistService = {
  /** Admin overview of customer wishlists. */
  getAll(params = {}) {
    return apiClient.get('/admin/wishlists', { params });
  },

  getById(id) {
    return apiClient.get(`/admin/wishlists/${id}`);
  },
};

export default wishlistService;
