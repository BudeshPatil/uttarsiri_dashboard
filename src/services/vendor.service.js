import apiClient from '@/lib/apiClient';

const vendorService = {
  getAll(params = {}) {
    return apiClient.get('/vendors', { params });
  },
  getById(id) {
    return apiClient.get(`/vendors/admin/${id}`);
  },
};

export default vendorService;
