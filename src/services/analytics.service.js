import apiClient from '@/lib/apiClient';

const analyticsService = {
  getOverview(params = {}) {
    return apiClient.get('/analytics/overview', { params });
  },
  getSales(params = {}) {
    return apiClient.get('/analytics/sales', { params });
  },
  getOrders(params = {}) {
    return apiClient.get('/analytics/orders', { params });
  },
  getProducts(params = {}) {
    return apiClient.get('/analytics/products', { params });
  },
  getInventory(params = {}) {
    return apiClient.get('/analytics/inventory', { params });
  },
  getCustomers(params = {}) {
    return apiClient.get('/analytics/customers', { params });
  },
  getVendors(params = {}) {
    return apiClient.get('/analytics/vendors', { params });
  },
  export(params = {}) {
    return apiClient.get('/analytics/export', { params });
  },
};

export default analyticsService;
