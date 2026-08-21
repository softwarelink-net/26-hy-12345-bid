import type { AlertItem, AuthUser, SystemConfig, WorkOrder, WorkflowLog } from '@/types'
import {
  FALLBACK_ALERTS,
  FALLBACK_CONFIGS,
  FALLBACK_LOGS,
  FALLBACK_ORDERS,
  fallbackDashboard,
  publicUser,
} from '@/mocks/fallback'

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

function isApiUnavailable(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err)
  return /not found|404|failed to fetch|network|load failed/i.test(msg)
}

export async function loginApi(username: string, password: string) {
  try {
    return await request<{ success: boolean; token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
  } catch (err) {
    const demo = DEMO_USERS.find((u) => u.username === username && u.password === password)
    if (demo) {
      return { success: true, token: `demo.${demo.id}`, user: publicUser(demo) }
    }
    throw err
  }
}

export async function fetchOrders(params: Record<string, string | number> = {}) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined) q.set(k, String(v))
  })
  try {
    return await request<{ success: boolean; data: WorkOrder[]; total: number; page: number; pageSize: number }>(
      `/api/orders?${q.toString()}`,
    )
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    let rows = [...FALLBACK_ORDERS]
    const keyword = String(params.q || '')
    const district = String(params.district || '')
    const status = String(params.status || '')
    const category = String(params.category || '')
    if (keyword) rows = rows.filter((r) => [r.order_no, r.caller_name, r.subject].join(' ').includes(keyword))
    if (district) rows = rows.filter((r) => r.district_code === district)
    if (status) rows = rows.filter((r) => r.status === status)
    if (category) rows = rows.filter((r) => r.category_l1 === category)
    return { success: true, data: rows, total: rows.length, page: 1, pageSize: rows.length }
  }
}

export async function fetchOrder(id: string) {
  try {
    return await request<{ success: boolean; data: WorkOrder; logs: WorkflowLog[] }>(`/api/orders/${id}`)
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    const data = FALLBACK_ORDERS.find((o) => o.id === id)
    if (!data) throw err
    return { success: true, data, logs: FALLBACK_LOGS.filter((l) => l.order_id === id) }
  }
}

export async function createOrder(payload: Record<string, string>) {
  try {
    return await request<{ success: boolean; data: Record<string, unknown> }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return {
      success: true,
      data: {
        id: `ord-local-${Date.now()}`,
        order_no: `HY12345-LOCAL`,
        nlp: { ai_nlp_suggestion: payload.assigned_dept || '源城区住房和城乡建设局', matched: true },
        persisted: false,
      },
    }
  }
}

export async function dispatchOrder(id: string, to_dept: string, opinion: string, action = 'DISPATCH') {
  try {
    return await request(`/api/orders/${id}/dispatch`, {
      method: 'POST',
      body: JSON.stringify({ to_dept, opinion, action }),
    })
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true }
  }
}

export async function handleOrder(id: string, opinion: string, action: 'ACCEPT' | 'COMPLETE' | 'REJECT') {
  try {
    return await request(`/api/orders/${id}/handle`, {
      method: 'POST',
      body: JSON.stringify({ opinion, action }),
    })
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true }
  }
}

export async function fetchDashboard() {
  try {
    return await request<{ success: boolean; data: Record<string, unknown> }>('/api/dashboard/stats')
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true, data: fallbackDashboard() }
  }
}

export async function fetchAlerts() {
  try {
    return await request<{ success: boolean; data: AlertItem[] }>('/api/alerts')
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true, data: FALLBACK_ALERTS }
  }
}

export async function resolveAlert(id: string) {
  try {
    return await request(`/api/alerts/${id}/resolve`, { method: 'POST' })
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true }
  }
}

export async function fetchConfigs() {
  try {
    return await request<{ success: boolean; data: SystemConfig[] }>('/api/system/configs')
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true, data: FALLBACK_CONFIGS }
  }
}

export async function updateConfig(config_key: string, config_value: string) {
  try {
    return await request('/api/system/configs', {
      method: 'POST',
      body: JSON.stringify({ config_key, config_value }),
    })
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    const hit = FALLBACK_CONFIGS.find((c) => c.config_key === config_key)
    if (hit) hit.config_value = config_value
    return { success: true }
  }
}

export async function fetchAudit() {
  try {
    return await request<{ success: boolean; data: Array<Record<string, unknown>> }>('/api/audit')
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    return { success: true, data: [] }
  }
}

export async function fetchTender() {
  try {
    return await request<{ success: boolean; data: Record<string, unknown> }>('/api/tender')
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    throw err
  }
}

export async function fetchHotlineSession() {
  try {
    return await request<{ success: boolean; data: Record<string, unknown> }>('/api/hotline/session')
  } catch (err) {
    if (!isApiUnavailable(err)) throw err
    throw err
  }
}
