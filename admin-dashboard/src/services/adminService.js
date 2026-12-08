import { apiGet, apiPost, apiPatch, apiPut } from '../lib/apiClient.js';

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const adminService = {
  dashboard: () => apiGet('/admin/dashboard'),

  alumni: {
    list: (params) => apiGet(`/admin/alumni${query(params)}`),
    invite: (payload) => apiPost('/admin/alumni/invite', payload),
    update: (id, payload) => apiPatch(`/admin/alumni/${id}`, payload),
  },
  events: {
    list: (params) => apiGet(`/admin/events${query(params)}`),
    create: (payload) => apiPost('/admin/events', payload),
    update: (id, payload) => apiPatch(`/admin/events/${id}`, payload),
  },
  visits: {
    list: () => apiGet('/admin/visit-logs'),
    create: (payload) => apiPost('/admin/visit-logs', payload),
    update: (id, payload) => apiPatch(`/admin/visit-logs/${id}`, payload),
  },
  engagement: {
    get: () => apiGet('/admin/engagement'),
    awardPoints: (payload) => apiPost('/admin/points', payload),
    processRedemption: (id, payload) => apiPatch(`/admin/reward-redemptions/${id}`, payload),
  },
  announcements: {
    list: () => apiGet('/admin/announcements'),
    create: (payload) => apiPost('/admin/announcements', payload),
    update: (id, payload) => apiPatch(`/admin/announcements/${id}`, payload),
  },
  yearbooks: {
    list: () => apiGet('/admin/yearbooks'),
    save: (batchYear, payload) => apiPut(`/admin/yearbooks/${batchYear}`, payload),
  },
  jobs: {
    list: () => apiGet('/admin/jobs'),
    create: (payload) => apiPost('/admin/jobs', payload),
    update: (id, payload) => apiPatch(`/admin/jobs/${id}`, payload),
  },
  reports: () => apiGet('/admin/reports/overview'),
  messages: {
    conversations: () => apiGet('/admin/conversations'),
    thread: (conversationId) => apiGet(`/admin/conversations/${conversationId}/messages`),
    send: (conversationId, body) => apiPost(`/admin/conversations/${conversationId}/messages`, { body }),
  },
  settings: {
    list: () => apiGet('/admin/settings'),
    save: (key, setting_value, description) => apiPut(`/admin/settings/${encodeURIComponent(key)}`, { setting_value, description }),
  },
};
