import apiClient from '@/lib/apiClient';

const translationService = {
  getByLanguage(language, params = {}) {
    return apiClient.get(`/translations/${language}`, { params });
  },
};

export default translationService;
