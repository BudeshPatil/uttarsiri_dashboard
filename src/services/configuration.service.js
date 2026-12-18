import apiClient from '@/lib/apiClient';

const configurationService = {
  getAll(params = {}) {
    return apiClient.get('/configurations', { params });
  },

  getByKey(key, params = {}) {
    return apiClient.get(`/configurations/${encodeURIComponent(key)}`, { params });
  },

  update(key, value) {
    return apiClient.put(`/configurations/${encodeURIComponent(key)}`, { value });
  },

  batchUpdate(updates) {
    return apiClient.put('/configurations/batch', { updates });
  },

  syncFromEnv(overwrite = false) {
    return apiClient.post('/configurations/sync-env', { overwrite });
  },
};

export default configurationService;
