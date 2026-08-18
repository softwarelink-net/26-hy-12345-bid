import {
  type Env,
  FALLBACK_ALERTS,
  FALLBACK_ORDERS,
  json,
  queryAll,
  requireAuth,
  slaBadge,
} from '../lib'

const DISTRICT_LAYOUT = [
  { code: '441602', name: '源城区', left: '42%', top: '58%' },
  { code: '441621', name: '紫金县', left: '62%', top: '70%' },
  { code: '441622', name: '龙川县', left: '72%', top: '38%' },
  { code: '441623', name: '连平县', left: '38%', top: '28%' },
  { code: '441624', name: '和平县', left: '58%', top: '22%' },
  { code: '441625', name: '东源县', left: '48%', top: '48%' },
]

export async function handleDashboard(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  let orders = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM hy12345_orders')
  if (!orders || !orders.length) orders = FALLBACK_ORDERS as unknown as Record<string, unknown>[]

  let alerts = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM hy12345_alerts WHERE is_rectified = 0')
  if (!alerts || !alerts.length) alerts = FALLBACK_ALERTS.filter((a) => a.is_rectified === 0) as unknown as Record<string, unknown>[]

  const total = orders.length
  const pending = orders.filter((p) => p.status === 'PENDING_DISPATCH').length
  const processing = orders.filter((p) => p.status === 'PROCESSING' || p.status === 'UNDER_REVIEW').length
  const resolved = orders.filter((p) => p.status === 'RESOLVED' || p.status === 'CLOSED').length
  const overdue = orders.filter((p) => slaBadge(String(p.sla_deadline)) === 'RED').length
  const scored = orders.filter((p) => Number(p.satisfaction_score || 0) > 0)
  const satisfaction =
    scored.length > 0
      ? Math.round((scored.reduce((s, p) => s + Number(p.satisfaction_score || 0), 0) / scored.length) * 20)
      : 96
  const slaRate = total ? Math.round(((total - overdue) / total) * 1000) / 10 : 100

  const byCategory: Record<string, number> = {}
  const byChannel: Record<string, number> = {}
  const byDistrict: Record<string, { name: string; count: number; urgent: number }> = {}
  for (const p of orders) {
    const cat = String(p.category_l1 || '其他')
    byCategory[cat] = (byCategory[cat] || 0) + 1
    const ch = String(p.source_channel || 'PHONE')
    byChannel[ch] = (byChannel[ch] || 0) + 1
    const code = String(p.district_code || '')
    const name = String(p.district_name || code)
    if (!byDistrict[code]) byDistrict[code] = { name, count: 0, urgent: 0 }
    byDistrict[code].count += 1
    if (p.priority === 'URGENT' || p.priority === 'CRITICAL') byDistrict[code].urgent += 1
  }

  const heatmap = DISTRICT_LAYOUT.map((r) => ({
    ...r,
    count: byDistrict[r.code]?.count || 0,
    urgent: byDistrict[r.code]?.urgent || 0,
  }))

  const hourly = Array.from({ length: 24 }).map((_, h) => ({
    h: `${String(h).padStart(2, '0')}:00`,
    n: 8 + ((h * 5 + 3) % 17) + (h >= 8 && h <= 11 ? 14 : 0) + (h >= 14 && h <= 17 ? 10 : 0),
  }))

  const enrichedAlerts = alerts.map((a) => {
    const order = orders.find((o) => o.id === a.order_id)
    return {
      ...a,
      order_no: a.order_no || order?.order_no,
      subject: a.subject || order?.subject,
    }
  })

  return json({
    success: true,
    data: {
      kpis: {
        total,
        pending,
        processing,
        resolved,
        overdue,
        slaRate,
        satisfaction,
        redAlerts: alerts.filter((a) => a.alert_type === 'RED_SUPERVISE').length,
        yellowAlerts: alerts.filter((a) => a.alert_type === 'YELLOW_WARNING').length,
        queue: 6,
      },
      byCategory: Object.entries(byCategory).map(([name, value]) => ({ name, value })),
      byChannel: Object.entries(byChannel).map(([name, value]) => ({ name, value })),
      heatmap,
      hourly,
      alerts: enrichedAlerts,
      latest: orders.slice(0, 8),
    },
  })
}
