import {
  type Env,
  type AuthUser,
  FALLBACK_ALERTS,
  FALLBACK_LOGS,
  FALLBACK_ORDERS,
  error,
  isMaskEnabled,
  isNlpEnabled,
  json,
  maskIdCard,
  maskPhone,
  newId,
  nlpRecommend,
  nowSql,
  parseBody,
  queryAll,
  queryFirst,
  requireAuth,
  runSql,
  slaBadge,
  writeAudit,
} from '../lib'

type OrderRow = Record<string, unknown> & {
  id: string
  sla_deadline: string
  caller_id_card: string
  caller_phone: string
  assigned_dept?: string | null
  department?: string
}

function applyMask(row: OrderRow, mask: boolean) {
  return {
    ...row,
    caller_id_card: maskIdCard(String(row.caller_id_card || ''), mask),
    caller_phone: maskPhone(String(row.caller_phone || ''), mask),
    sla_badge: slaBadge(String(row.sla_deadline || nowSql())),
  }
}

function filterByRole(rows: OrderRow[], user: AuthUser) {
  if (user.role === 'ROLE_DEPT_HANDLER') {
    const dept = user.department || ''
    return rows.filter((r) => String(r.assigned_dept || '').includes(dept.replace(/局$/, '')) || String(r.assigned_dept || '') === dept)
  }
  return rows
}

export async function handleListOrders(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim()
  const district = url.searchParams.get('district') || ''
  const status = url.searchParams.get('status') || ''
  const category = url.searchParams.get('category') || ''
  const priority = url.searchParams.get('priority') || ''
  const page = Math.max(1, Number(url.searchParams.get('page') || 1))
  const pageSize = Math.min(50, Math.max(5, Number(url.searchParams.get('pageSize') || 12)))

  let rows = await queryAll<OrderRow>(env, 'SELECT * FROM hy12345_orders ORDER BY created_at DESC')
  if (!rows || !rows.length) rows = FALLBACK_ORDERS as OrderRow[]

  rows = filterByRole(rows, auth.user)
  if (q) {
    rows = rows.filter((r) =>
      [r.order_no, r.caller_name, r.subject, r.category_l1, r.district_name, r.assigned_dept].join(' ').includes(q),
    )
  }
  if (district) rows = rows.filter((r) => String(r.district_code) === district || String(r.district_name).includes(district))
  if (status) rows = rows.filter((r) => r.status === status)
  if (category) rows = rows.filter((r) => r.category_l1 === category)
  if (priority) rows = rows.filter((r) => r.priority === priority)

  const mask = await isMaskEnabled(env)
  const total = rows.length
  const sliced = rows.slice((page - 1) * pageSize, page * pageSize).map((r) => applyMask(r, mask))

  await writeAudit(env, auth.user, 'LIST_ORDERS', request, 200)
  return json({ success: true, data: sliced, total, page, pageSize })
}

export async function handleGetOrder(request: Request, env: Env, id: string) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  let row = await queryFirst<OrderRow>(env, 'SELECT * FROM hy12345_orders WHERE id = ?', [id])
  if (!row) row = (FALLBACK_ORDERS.find((p) => p.id === id) as OrderRow | undefined) || null
  if (!row) return error('工单不存在', 404)

  let logs = await queryAll(env, 'SELECT * FROM hy12345_workflow_logs WHERE order_id = ? ORDER BY created_at ASC', [id])
  if (!logs || !logs.length) logs = FALLBACK_LOGS.filter((l) => l.order_id === id)

  const mask = await isMaskEnabled(env)
  await writeAudit(env, auth.user, 'VIEW_ORDER', request, 200)
  return json({ success: true, data: applyMask(row, mask), logs })
}

export async function handleCreateOrder(request: Request, env: Env) {
  const auth = await requireAuth(request, env, ['ROLE_HOTLINE_DISPATCHER'])
  if (auth.error) return auth.error
  const body = await parseBody<Record<string, string>>(request)
  if (!body?.caller_name || !body?.subject || !body?.content) {
    return error('请完整填写市民姓名、诉求主题与内容')
  }

  const nlpOn = await isNlpEnabled(env)
  const rec = nlpOn
    ? nlpRecommend(body.subject, body.content, body.district_name || '源城区')
    : {
        category_l1: body.category_l1 || '城乡建设',
        category_l2: body.category_l2 || '综合诉求',
        assigned_dept: body.assigned_dept || '',
        ai_nlp_suggestion: body.assigned_dept || '',
        matched: false,
        score: 0,
      }

  const id = newId('ord')
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const orderNo = `HY12345-${stamp}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`
  const hours = 72
  const deadline = new Date(Date.now() + hours * 3600000).toISOString().slice(0, 19).replace('T', ' ')

  const ok = await runSql(
    env,
    `INSERT INTO hy12345_orders (
      id, order_no, source_channel, caller_name, caller_phone, caller_id_card,
      district_code, district_name, category_l1, category_l2, subject, content,
      ai_asr_transcript, ai_nlp_suggestion, assigned_dept, priority, status, sla_deadline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_DISPATCH', ?)`,
    [
      id,
      orderNo,
      body.source_channel || 'PHONE',
      body.caller_name,
      body.caller_phone || '',
      body.caller_id_card || '',
      body.district_code || '441602',
      body.district_name || '源城区',
      body.category_l1 || rec.category_l1,
      body.category_l2 || rec.category_l2,
      body.subject,
      body.content,
      body.ai_asr_transcript || '',
      rec.ai_nlp_suggestion,
      body.assigned_dept || rec.assigned_dept,
      body.priority || 'NORMAL',
      deadline,
    ],
  )

  await runSql(
    env,
    `INSERT INTO hy12345_workflow_logs (id, order_id, operator_id, operator_name, action_type, from_dept, to_dept, opinion)
     VALUES (?, ?, ?, ?, 'CREATE', ?, ?, ?)`,
    [
      newId('log'),
      id,
      auth.user.id,
      auth.user.full_name,
      '12345热线运营中心',
      body.assigned_dept || rec.assigned_dept,
      rec.matched ? `NLP 智能推荐承办单位：${rec.ai_nlp_suggestion}` : '人工受理建单，待派单中心确认权责。',
    ],
  )

  await writeAudit(env, auth.user, 'CREATE_ORDER', request, ok ? 200 : 200)
  return json({
    success: true,
    data: {
      id,
      order_no: orderNo,
      nlp: rec,
      persisted: ok,
    },
  })
}

export async function handleDispatch(request: Request, env: Env, id: string) {
  const auth = await requireAuth(request, env, ['ROLE_HOTLINE_DISPATCHER'])
  if (auth.error) return auth.error
  const body = await parseBody<{ to_dept?: string; opinion?: string; action?: string }>(request)
  const toDept = body?.to_dept?.trim()
  if (!toDept) return error('请指定承办单位')

  const action = body?.action === 'REJECT' ? 'REJECT' : body?.action === 'CONSULT' ? 'CONSULT' : body?.action === 'TRANSFER' ? 'TRANSFER' : 'DISPATCH'
  const nextStatus = action === 'REJECT' ? 'REJECTED' : 'PROCESSING'

  await runSql(env, 'UPDATE hy12345_orders SET assigned_dept = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
    toDept,
    nextStatus,
    id,
  ])
  await runSql(
    env,
    `INSERT INTO hy12345_workflow_logs (id, order_id, operator_id, operator_name, action_type, from_dept, to_dept, opinion)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId('log'),
      id,
      auth.user.id,
      auth.user.full_name,
      action,
      '12345热线运营中心',
      toDept,
      body?.opinion || '按权责清单转派，请限期核查反馈。',
    ],
  )
  await writeAudit(env, auth.user, 'DISPATCH_ORDER', request, 200)
  return json({ success: true })
}

export async function handleOpinion(request: Request, env: Env, id: string) {
  const auth = await requireAuth(request, env, ['ROLE_DEPT_HANDLER'])
  if (auth.error) return auth.error
  const body = await parseBody<{ opinion?: string; action?: string }>(request)
  if (!body?.opinion) return error('请填写处置意见')
  const action = body.action === 'COMPLETE' ? 'COMPLETE' : body.action === 'REJECT' ? 'REJECT' : 'ACCEPT'
  const status = action === 'COMPLETE' ? 'RESOLVED' : action === 'REJECT' ? 'REJECTED' : 'PROCESSING'

  await runSql(env, 'UPDATE hy12345_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id])
  await runSql(
    env,
    `INSERT INTO hy12345_workflow_logs (id, order_id, operator_id, operator_name, action_type, from_dept, to_dept, opinion)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [newId('log'), id, auth.user.id, auth.user.full_name, action, auth.user.department, auth.user.department, body.opinion],
  )
  await writeAudit(env, auth.user, 'HANDLE_ORDER', request, 200)
  return json({ success: true })
}

export async function handleAlerts(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error
  let rows = await queryAll(
    env,
    `SELECT a.*, o.order_no, o.subject FROM hy12345_alerts a
     LEFT JOIN hy12345_orders o ON o.id = a.order_id
     WHERE a.is_rectified = 0
     ORDER BY a.created_at DESC`,
  )
  if (!rows || !rows.length) rows = FALLBACK_ALERTS.filter((a) => a.is_rectified === 0)
  return json({ success: true, data: rows })
}

export async function handleResolveAlert(request: Request, env: Env, id: string) {
  const auth = await requireAuth(request, env, ['ROLE_HOTLINE_DISPATCHER'])
  if (auth.error) return auth.error
  await runSql(env, 'UPDATE hy12345_alerts SET is_rectified = 1 WHERE id = ?', [id])
  await writeAudit(env, auth.user, 'RESOLVE_ALERT', request, 200)
  return json({ success: true })
}
