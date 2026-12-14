import apiClient, { isMockEnabled } from './apiClient';

export const ENDPOINT_ACTIONS = {
  CHECK_DISK_SPACE: {
    label: 'Check Disk Space',
    risk: 'LOW',
    remediation: false,
  },
  CHECK_NETWORK: {
    label: 'Check Network Connectivity',
    risk: 'LOW',
    remediation: false,
  },
  CHECK_PRINT_SPOOLER: {
    label: 'Check Print Spooler',
    risk: 'LOW',
    remediation: false,
  },
  FLUSH_DNS_CACHE: {
    label: 'Flush DNS Cache',
    risk: 'MEDIUM',
    remediation: true,
  },
  RESTART_PRINT_SPOOLER: {
    label: 'Restart Print Spooler',
    risk: 'MEDIUM',
    remediation: true,
  },
};

export const ACTIVE_EXECUTION_STATUSES = [
  'PENDING_APPROVAL',
  'QUEUED',
  'AWAITING_CONSENT',
  'EXECUTING',
  'AWAITING_VERIFICATION',
];

export const getRecommendedAction = (result) => {
  const action = result?.suggestedResolution?.action;

  if (typeof action !== 'string') return null;

  const normalized = action.trim().toUpperCase();
  const policy = ENDPOINT_ACTIONS[normalized];

  if (!policy) return null;

  if (result.riskLevel !== policy.risk) return null;

  return normalized;
};

const request = async (method, url, data) => {
  if (isMockEnabled()) {
    throw new Error(
      'Endpoint execution requires the real backend. Disable mock API mode.'
    );
  }

  const response = await apiClient.request({
    method,
    url,
    data,
    timeout: 30000,
  });

  return response.data;
};

const encode = (value) => encodeURIComponent(String(value));

export const endpointService = {
  registerDevice: (deviceName) =>
    request('POST', '/api/devices/register', {
      deviceName,
      operatingSystem: 'Windows',
    }),

  getMyDevices: () =>
    request('GET', '/api/devices/my'),

  deactivateDevice: (deviceId) =>
    request(
      'PUT',
      `/api/devices/${encode(deviceId)}/deactivate`
    ),

  createExecution: (ticketId, deviceId, action) =>
    request('POST', '/api/executions/request', {
      ticketId: Number(ticketId),
      deviceId,
      action,
    }),

  getExecution: (requestId) =>
    request(
      'GET',
      `/api/executions/${encode(requestId)}`
    ),

  getTicketExecutions: (ticketId) =>
    request(
      'GET',
      `/api/executions/ticket/${encode(ticketId)}`
    ),

  cancelExecution: (requestId) =>
    request(
      'PUT',
      `/api/executions/${encode(requestId)}/cancel`
    ),

  getPendingApprovals: () =>
    request('GET', '/api/execution-approvals/pending'),

  getTicketApprovals: (ticketId) =>
    request(
      'GET',
      `/api/execution-approvals/ticket/${encode(ticketId)}`
    ),

  reviewExecution: (requestId, approved, notes) =>
    request(
      'PUT',
      `/api/execution-approvals/${encode(requestId)}/decision`,
      { approved, notes }
    ),

  verifyExecution: (requestId, issueResolved, notes) =>
    request(
      'PUT',
      `/api/execution-verifications/${encode(requestId)}`,
      { issueResolved, notes }
    ),
};

export default endpointService;