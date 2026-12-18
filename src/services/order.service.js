import apiClient from '@/lib/apiClient';
import analyticsService from '@/services/analytics.service';

/**
 * Admin order views use analytics aggregations (full order list for admins).
 * Customer-scoped `/orders` remains for storefront checkout flows.
 */
const orderService = {
  getAll(params = {}) {
    return analyticsService.getOrders(params);
  },

  getSummary(params = {}) {
    return analyticsService.getOverview(params);
  },

  getById(id) {
    return apiClient.get(`/orders/${id}`);
  },

  cancel(id, reason) {
    return apiClient.post(`/orders/${id}/cancel`, { reason });
  },
};

export default orderService;
