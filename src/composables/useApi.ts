import type { AlertItem, AuthUser, SystemConfig, WorkOrder, WorkflowLog } from '@/types'

const TOKEN_KEY = 'hy12345_token'

export const DEMO_USERS: Array<AuthUser & { password: string }> = [
  {
    id: 'u-01',
    username: 'admin',
    password: 'Admin@2026',
    full_name: '系统管理员',
    department: '河源市政务服务和数据管理局',
    role: 'ROLE_SUPER_ADMIN',
    phone: '13827880001',
  },
  {
    id: 'u-02',
    username: 'dispatcher',
    password: 'Dispatch@2026',
    full_name: '陈淑珍',
    department: '河源市12345热线运营中心',
    role: 'ROLE_HOTLINE_DISPATCHER',
    phone: '13827880002',
  },
  {
    id: 'u-03',
    username: 'handler',
    password: 'Handler@2026',
    full_name: '黄家荣',
    department: '河源市源城区住房和城乡建设局',
    role: 'ROLE_DEPT_HANDLER',
    phone: '13827880003',
  },
  {
    id: 'u-04',
    username: 'leader',
    password: 'Leader@2026',
    full_name: '张主任',
    department: '河源市政务服务和数据管理局领导班子',
    role: 'ROLE_DECISION_MAKER',
    phone: '13827880004',
  },
]

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY) || ''
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(path, { ...init, headers })
  const data = (await res.json().catch(() => ({}))) as T & { success?: boolean; error?: string }
  if (!res.ok || (data && data.success === false)) {
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return data
}

export async function loginApi(username: string, password: string) {
  return request<{ success: boolean; token: string; user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export async function fetchOrders(params: Record<string, string | number> = {}) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined) q.set(k, String(v))
  })
  return request<{ success: boolean; data: WorkOrder[]; total: number; page: number; pageSize: number }>(
    `/api/orders?${q.toString()}`,
  )
}

export async function fetchOrder(id: string) {
  return request<{ success: boolean; data: WorkOrder; logs: WorkflowLog[] }>(`/api/orders/${id}`)
}

export async function createOrder(payload: Record<string, string>) {
  return request<{ success: boolean; data: Record<string, unknown> }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function dispatchOrder(id: string, to_dept: string, opinion: string, action = 'DISPATCH') {
  return request(`/api/orders/${id}/dispatch`, {
    method: 'POST',
    body: JSON.stringify({ to_dept, opinion, action }),
  })
}

export async function handleOrder(id: string, opinion: string, action: 'ACCEPT' | 'COMPLETE' | 'REJECT') {
  return request(`/api/orders/${id}/handle`, {
    method: 'POST',
    body: JSON.stringify({ opinion, action }),
  })
}

export async function fetchDashboard() {
  return request<{ success: boolean; data: Record<string, unknown> }>('/api/dashboard/stats')
}

export async function fetchAlerts() {
  return request<{ success: boolean; data: AlertItem[] }>('/api/alerts')
}

export async function resolveAlert(id: string) {
  return request(`/api/alerts/${id}/resolve`, { method: 'POST' })
}

export async function fetchConfigs() {
  return request<{ success: boolean; data: SystemConfig[] }>('/api/system/configs')
}

export async function updateConfig(config_key: string, config_value: string) {
  return request('/api/system/configs', {
    method: 'POST',
    body: JSON.stringify({ config_key, config_value }),
  })
}

export async function fetchAudit() {
  return request<{ success: boolean; data: Array<Record<string, unknown>> }>('/api/audit')
}

export async function fetchTender() {
  return request<{ success: boolean; data: Record<string, unknown> }>('/api/tender')
}

export async function fetchHotlineSession() {
  return request<{ success: boolean; data: Record<string, unknown> }>('/api/hotline/session')
}
