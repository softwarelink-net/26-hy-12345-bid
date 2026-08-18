import type { Env } from './lib'
import { CORS_HEADERS, json } from './lib'
import { handleLogin, handleMe } from './handlers/auth'
import {
  handleAlerts,
  handleCreateOrder,
  handleDispatch,
  handleGetOrder,
  handleListOrders,
  handleOpinion,
  handleResolveAlert,
} from './handlers/orders'
import { handleDashboard } from './handlers/dashboard'
import { handleAuditLogs, handleConfigs, handleHotlineSession, handleUpdateConfig } from './handlers/system'
import { handleHealth, handleTender } from './handlers/tender'

function matchParam(pathname: string, pattern: string) {
  const pParts = pathname.replace(/\/$/, '').split('/')
  const tParts = pattern.split('/')
  if (pParts.length !== tParts.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < tParts.length; i++) {
    if (tParts[i].startsWith(':')) params[tParts[i].slice(1)] = decodeURIComponent(pParts[i])
    else if (tParts[i] !== pParts[i]) return null
  }
  return params
}

export async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname.replace(/\/$/, '') || '/'
  const method = request.method.toUpperCase()

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }

  if (path === '/api/health' && method === 'GET') return handleHealth(env)
  if (path === '/api/tender' && method === 'GET') return handleTender()
  if (path === '/api/auth/login' && method === 'POST') return handleLogin(request, env)
  if (path === '/api/auth/me' && method === 'GET') return handleMe(request, env)
  if (path === '/api/orders' && method === 'GET') return handleListOrders(request, env)
  if (path === '/api/orders' && method === 'POST') return handleCreateOrder(request, env)
  if (path === '/api/dashboard/stats' && method === 'GET') return handleDashboard(request, env)
  if (path === '/api/alerts' && method === 'GET') return handleAlerts(request, env)
  if (path === '/api/system/configs' && method === 'GET') return handleConfigs(request, env)
  if (path === '/api/system/configs' && (method === 'POST' || method === 'PATCH')) return handleUpdateConfig(request, env)
  if (path === '/api/audit' && method === 'GET') return handleAuditLogs(request, env)
  if (path === '/api/hotline/session' && method === 'GET') return handleHotlineSession(request, env)

  const dispatch = matchParam(path, '/api/orders/:id/dispatch')
  if (dispatch && method === 'POST') return handleDispatch(request, env, dispatch.id)

  const handle = matchParam(path, '/api/orders/:id/handle')
  if (handle && method === 'POST') return handleOpinion(request, env, handle.id)

  const one = matchParam(path, '/api/orders/:id')
  if (one && method === 'GET') return handleGetOrder(request, env, one.id)

  const alert = matchParam(path, '/api/alerts/:id/resolve')
  if (alert && method === 'POST') return handleResolveAlert(request, env, alert.id)

  return json({ success: false, error: 'Not Found' }, 404)
}
