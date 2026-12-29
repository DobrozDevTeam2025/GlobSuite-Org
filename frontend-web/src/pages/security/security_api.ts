import { apiClient } from '../../api/client';

const unwrap = <T>(res: any): T[] => (res?.data?.results ? res.data.results : Array.isArray(res?.data) ? res.data : []);

export const securityApi = {
  getOverview: async () => (await apiClient.get('/security/overview/')).data,
  getLoginHistory: async (params?: Record<string, string>) => unwrap<any>(await apiClient.get('/security/login-history/', { params })),
  getSessions: async () => unwrap<any>(await apiClient.get('/security/sessions/')),
  revokeSession: async (id: number) => (await apiClient.post(`/security/sessions/${id}/revoke/`)).data,
  revokeAllSessions: async (userId?: number) => (await apiClient.post('/security/sessions/revoke-all/', userId ? { user_id: userId } : {})).data,
  manageMfa: async (payload: { action: 'setup' | 'enable' | 'disable'; code?: string; password?: string }) =>
    (await apiClient.post('/security/mfa/', payload)).data,
  getScopes: async () => unwrap<any>(await apiClient.get('/security/scopes/')),
  createScope: async (payload: any) => (await apiClient.post('/security/scopes/', payload)).data,
  getUsers: async () => unwrap<any>(await apiClient.get('/roles/child-users/')),
  toggleUserLockState: async (userId: number, mode: 'unlock' | 'suspend') =>
    (await apiClient.post(`/security/users/${userId}/lock-state/`, { mode })).data,
  getRoles: async () => unwrap<any>(await apiClient.get('/roles/')),
  getPermissions: async () => unwrap<any>(await apiClient.get('/roles/permissions/')),
  getAuditLogs: async () => unwrap<any>(await apiClient.get('/audit-logs/')),
  getApiActivity: async () => unwrap<any>(await apiClient.get('/security/api-activity/')),
  getFiles: async () => unwrap<any>(await apiClient.get('/security/files/')),
  uploadFile: async (formData: FormData) =>
    (await apiClient.post('/security/files/', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data,
  issueSignedUrl: async (fileId: number) => (await apiClient.post(`/security/files/${fileId}/signed-url/`)).data,
  getFileAccessLogs: async () => unwrap<any>(await apiClient.get('/security/files/access_logs/')),
  getPolicyConfig: async () => (await apiClient.get('/security/config/')).data,
  updatePolicyConfig: async (payload: Record<string, any>) => (await apiClient.patch('/security/config/', payload)).data,
  getBackups: async () => unwrap<any>(await apiClient.get('/security/backups/')),
  triggerBackupCheck: async () => (await apiClient.post('/security/backups/trigger-check/')).data,
};
