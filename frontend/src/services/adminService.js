import apiClient from './apiClient';

const BASE = '/api/admin';

export const adminService = {
  getDashboard: async () =>
    (await apiClient.get(`${BASE}/dashboard`)).data,

  getUsers: async () =>
    (await apiClient.get(`${BASE}/users`)).data,

  getEngineers: async () =>
    (await apiClient.get(`${BASE}/engineers`)).data,

  createEngineer: async (data) =>
    (await apiClient.post(`${BASE}/engineers`, data)).data,

  updateEngineer: async (id, data) =>
    (await apiClient.put(`${BASE}/engineers/${id}`, data)).data,

  setEngineerActive: async (id, enabled) =>
    (await apiClient.put(
      `${BASE}/engineers/${id}/active`,
      { enabled }
    )).data,

  setEngineerPermission: async (id, enabled) =>
    (await apiClient.put(
      `${BASE}/engineers/${id}/remediation-permission`,
      { enabled }
    )).data,

  getDepartments: async () =>
    (await apiClient.get(`${BASE}/departments`)).data,

  createDepartment: async (departmentName) =>
    (await apiClient.post(
      `${BASE}/departments`,
      { departmentName }
    )).data,

  getRemediationPolicy: async () =>
    (await apiClient.get(`${BASE}/remediation-policy`)).data,

  setRemediationPolicy: async (enabled) =>
    (await apiClient.put(
      `${BASE}/remediation-policy`,
      { enabled }
    )).data,

  getAuditLogs: async () =>
    (await apiClient.get(`${BASE}/audit-logs`)).data,
};