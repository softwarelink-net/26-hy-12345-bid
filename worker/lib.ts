export interface Env {
  Allworld: D1Database
  ASSETS?: Fetcher
  STORAGE?: R2Bucket
  SITES?: R2Bucket
  JWT_SECRET: string
  PROJECT_SLUG: string
  REPO_NAME: string
  DEPLOYMENT_HOST: string
  HOST_DOMAIN: string
  ROOT_DOMAIN: string
}

export type Role =
  | 'ROLE_SUPER_ADMIN'
  | 'ROLE_HOTLINE_DISPATCHER'
  | 'ROLE_DEPT_HANDLER'
  | 'ROLE_DECISION_MAKER'

export interface AuthUser {
  id: string
  username: string
  full_name: string
  department: string
  role: Role
  phone?: string
  agent_status?: string
}

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export const DEMO_PASSWORDS: Record<string, string> = {
  admin: 'Admin@2026',
  dispatcher: 'Dispatch@2026',
  handler: 'Handler@2026',
  leader: 'Leader@2026',
}

export const MOCK_USERS: AuthUser[] = [
  {
    id: 'u-01',
    username: 'admin',
    full_name: '系统管理员',
    department: '河源市政务服务和数据管理局',
    role: 'ROLE_SUPER_ADMIN',
    phone: '13827880001',
    agent_status: 'IDLE',
  },
  {
    id: 'u-02',
    username: 'dispatcher',
    full_name: '陈淑珍',
    department: '河源市12345热线运营中心',
    role: 'ROLE_HOTLINE_DISPATCHER',
    phone: '13827880002',
    agent_status: 'BUSY',
  },
  {
    id: 'u-03',
    username: 'handler',
    full_name: '黄家荣',
    department: '河源市源城区住房和城乡建设局',
    role: 'ROLE_DEPT_HANDLER',
    phone: '13827880003',
    agent_status: 'IDLE',
  },
  {
    id: 'u-04',
    username: 'leader',
    full_name: '张主任',
    department: '河源市政务服务和数据管理局领导班子',
    role: 'ROLE_DECISION_MAKER',
    phone: '13827880004',
    agent_status: 'IDLE',
  },
]

export function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  })
}

export function error(message: string, status = 400) {
  return json({ success: false, error: message }, status)
}

export async function parseBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

export function getDB(env: Env): D1Database | undefined {
  return env.Allworld
}

function bytesToBase64Url(bytes: ArrayBuffer | Uint8Array) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let bin = ''
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i])
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

function utf8ToBase64Url(str: string) {
  return bytesToBase64Url(new TextEncoder().encode(str))
}

function base64UrlToBytes(s: string) {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/')
  const padded = pad + '='.repeat((4 - (pad.length % 4)) % 4)
  const bin = atob(padded)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function base64UrlToUtf8(s: string) {
  return new TextDecoder().decode(base64UrlToBytes(s))
}

export async function signJwt(payload: Record<string, unknown>, secret: string) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const h = utf8ToBase64Url(JSON.stringify(header))
  const p = utf8ToBase64Url(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + 8 * 3600 * 1000 }))
  const data = `${h}.${p}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))
  return `${data}.${bytesToBase64Url(sig)}`
}

export async function verifyJwt(token: string, secret: string) {
  if (!token) return null
  const parts = token.replace(/^Bearer\s+/i, '').split('.')
  if (parts.length !== 3) return null
  const data = `${parts[0]}.${parts[1]}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const ok = await crypto.subtle.verify('HMAC', key, base64UrlToBytes(parts[2]), new TextEncoder().encode(data))
  if (!ok) return null
  try {
    const payload = JSON.parse(base64UrlToUtf8(parts[1])) as Record<string, unknown> & { exp?: number }
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

export async function requireAuth(request: Request, env: Env, roles: Role[] = []) {
  const auth = request.headers.get('Authorization') || ''
  const secret = env.JWT_SECRET || 'hy-12345-bid-demo-jwt-secret-2026'
  const payload = (await verifyJwt(auth, secret)) as AuthUser | null
  if (!payload?.id) return { error: error('未授权，请先登录', 401) }
  if (roles.length && payload.role !== 'ROLE_SUPER_ADMIN' && !roles.includes(payload.role)) {
    return { error: error('权限不足', 403) }
  }
  return { user: payload }
}

export async function queryAll<T = Record<string, unknown>>(env: Env, sql: string, binds: unknown[] = []) {
  const db = getDB(env)
  if (!db) return null
  try {
    const stmt = db.prepare(sql)
    const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all()
    return (res.results || []) as T[]
  } catch {
    return null
  }
}

export async function queryFirst<T = Record<string, unknown>>(env: Env, sql: string, binds: unknown[] = []) {
  const db = getDB(env)
  if (!db) return null
  try {
    const stmt = db.prepare(sql)
    return (binds.length ? await stmt.bind(...binds).first() : await stmt.first()) as T | null
  } catch {
    return null
  }
}

export async function runSql(env: Env, sql: string, binds: unknown[] = []) {
  const db = getDB(env)
  if (!db) return false
  try {
    const stmt = db.prepare(sql)
    if (binds.length) await stmt.bind(...binds).run()
    else await stmt.run()
    return true
  } catch {
    return false
  }
}

export function clientIp(request: Request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '127.0.0.1'
}

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
}

export function nowSql() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

export function maskIdCard(value: string, enabled = true) {
  if (!enabled || !value) return value
  if (value.length < 8) return '****'
  return `${value.slice(0, 4)}**********${value.slice(-4)}`
}

export function maskPhone(value: string, enabled = true) {
  if (!enabled || !value) return value
  if (value.length < 7) return '****'
  return `${value.slice(0, 3)}****${value.slice(-4)}`
}

async function flagOn(env: Env, key: string, fallback = true) {
  const row = await queryFirst<{ config_value: string }>(
    env,
    'SELECT config_value FROM hy12345_system_configs WHERE config_key = ?',
    [key],
  )
  if (!row) return fallback
  return row.config_value === 'true'
}

export async function isMaskEnabled(env: Env) {
  return flagOn(env, 'FEATURE_SM4_DATA_MASKING', true)
}

export async function isNlpEnabled(env: Env) {
  return flagOn(env, 'FEATURE_AI_AUTO_DISPATCH', true)
}

export async function isAsrEnabled(env: Env) {
  return flagOn(env, 'FEATURE_AI_ASR_DIALECT', true)
}

export async function writeAudit(
  env: Env,
  user: AuthUser | null | undefined,
  actionName: string,
  request: Request,
  statusCode: number,
) {
  const url = new URL(request.url)
  await runSql(
    env,
    `INSERT INTO hy12345_audit_logs (id, user_id, username, action_name, ip_address, request_uri, request_method, status_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId('aud'),
      user?.id || null,
      user?.username || 'anonymous',
      actionName,
      clientIp(request),
      url.pathname,
      request.method,
      statusCode,
    ],
  )
}

export function slaBadge(deadline: string, warningHours = 12): 'RED' | 'YELLOW' | 'GREEN' {
  const end = new Date(deadline.replace(' ', 'T') + '+08:00').getTime()
  const now = Date.now()
  const remainMs = end - now
  if (remainMs <= 0) return 'RED'
  if (remainMs <= warningHours * 3600000) return 'YELLOW'
  return 'GREEN'
}

export function nlpRecommend(subject: string, content: string, districtName = '源城区') {
  const text = `${subject} ${content}`
  const rules: Array<{ keys: string[]; category: string; l2: string; dept: string; score: number }> = [
    {
      keys: ['水压', '供水', '二次供水', '路灯', '电梯', '小区', '住房', '住建'],
      category: '城乡建设',
      l2: '市政设施管护',
      dept: `${districtName}住房和城乡建设局`,
      score: 0.91,
    },
    {
      keys: ['健身', '预付卡', '退费', '过期', '食品', '农贸', '短斤', '市监'],
      category: '市场监管',
      l2: '消费维权',
      dept: `${districtName}市场监督管理局`,
      score: 0.89,
    },
    {
      keys: ['路面', '坑洼', '公路', '班车', '客运', '交通'],
      category: '交通运输',
      l2: '公路养护与客运',
      dept: `${districtName}交通运输局`,
      score: 0.88,
    },
    {
      keys: ['养殖', '污水', '垃圾', '污染', '河道', '环保'],
      category: '生态环保',
      l2: '污染防治',
      dept: `${districtName}生态环境局`,
      score: 0.87,
    },
    {
      keys: ['卫生院', '医院', '医保', '就医', '排队', '卫生'],
      category: '卫生健康',
      l2: '基层医疗服务',
      dept: `${districtName}卫生健康局`,
      score: 0.9,
    },
  ]
  for (const rule of rules) {
    if (rule.keys.some((k) => text.includes(k))) {
      return {
        category_l1: rule.category,
        category_l2: rule.l2,
        assigned_dept: rule.dept,
        ai_nlp_suggestion: `${rule.dept}（匹配度 ${Math.round(rule.score * 100)}%）`,
        matched: true,
        score: rule.score,
      }
    }
  }
  return {
    category_l1: '城乡建设',
    category_l2: '综合诉求',
    assigned_dept: `${districtName}人民政府办公室`,
    ai_nlp_suggestion: `${districtName}人民政府办公室（综合兜底）`,
    matched: false,
    score: 0.42,
  }
}

export const TENDER = {
  title: '河源市12345政务服务便民热线系统智能化升级项目竞争性磋商公告',
  issuer: '河源市政务服务和数据管理局',
  project_no: 'CZZB26A016CS',
  publish_time: '2026-08-14 16:50',
  keywords: '河源市政务服务和数据管理局, 12345热线系统, 智能化升级, 政务热线, CZZB26A016CS, 广东政府采购, 智慧政务',
  summary:
    '河源市政务服务和数据管理局发布12345政务服务便民热线系统智能化升级项目竞争性磋商公告，预算211.02万元，包含三年运维，合同履行期限为自合同签订后6个月内完成整体项目建设、系统上线，交付验收后免费提供为期三年的运行维护服务。响应文件提交截止时间为2026年8月25日09:30。',
  budget: 2110200,
  deadline: '2026-08-25 09:30:00',
  period: '合同签订后6个月内完成建设上线，验收后免费运维三年',
  tech_points: [
    '多渠道全媒体话务统一接入：支持电话、微信小程序、粤省事等多终端诉求汇聚，毫秒级生成结构化工单。',
    'NLP 智能派单与知识库实时联动：基于政务语义图谱实现诉求自动分类、承办单位智能推荐及座席实时知识匹配。',
    '全流程穿透式督办与 SLA 红黄牌预警：建立“受理-派发-处置-答复-回访”闭环链条，自动化红黄牌预警。',
    '信创国密安全与高可用架构：敏感个人隐私数据国密级脱敏，基于极简无服务器架构支撑突发话务洪峰。',
  ],
  innovation: [
    '客家方言与政务热词语音辅助模型：优化方言与政务专用术语 ASR 识别精度，实现通话实时转写与智能填单。',
    '民情态势时空感知与预警研判：构建河源市源城区及各县域多维热点民生诉求图谱与突发群体诉求主动预警。',
  ],
  ca_guide: [
    '登录广东政府采购智慧云平台完成供应商注册与实名认证。',
    '申领符合国密 SM2 标准的 CA 数字证书（USB Key），安装驱动与签章控件。',
    '使用 CA 对响应文件加密签章后，于 2026 年 8 月 25 日 09:30 前完成网上递交。',
    '保留签章回执与文件哈希校验码，作为电子档案不可篡改存证。',
  ],
}

export const FALLBACK_ORDERS = [
  {
    id: 'ord-2026-001',
    order_no: 'HY12345-20260814-001',
    source_channel: 'PHONE',
    caller_name: '李伟强',
    caller_phone: '13827812345',
    caller_id_card: '441602198405123311',
    district_code: '441602',
    district_name: '源城区',
    category_l1: '城乡建设',
    category_l2: '市政供水管网',
    subject: '源城区新江路某住宅区夜间水压偏低影响用水反映',
    content:
      '反映源城区新江路高层住宅在晚高峰时段（20:00-22:00）水压严重不足，多次向物业反映未果，申请市政供水部门核查二次供水加压泵站运行情况。',
    ai_asr_transcript: '【实时语音转写】市民李先生来电反映源城区新江路高层住宅夜间水压不足，疑似二次供水加压泵故障，请求排查。',
    ai_nlp_suggestion: '源城区住房和城乡建设局 / 水务集团',
    assigned_dept: '源城区住房和城乡建设局',
    priority: 'URGENT',
    status: 'PROCESSING',
    sla_deadline: '2026-08-17 18:00:00',
    satisfaction_score: null,
    created_at: '2026-08-14 09:18:00',
  },
  {
    id: 'ord-2026-002',
    order_no: 'HY12345-20260814-002',
    source_channel: 'YUESHENGSHI',
    caller_name: '张美玲',
    caller_phone: '13500223344',
    caller_id_card: '441621199108204422',
    district_code: '441621',
    district_name: '紫金县',
    category_l1: '市场监管',
    category_l2: '预付卡消费维权',
    subject: '紫金县城某健身中心停业未退还会员卡余额投诉',
    content:
      '在紫金县乌石镇某健身房办理两年期会员卡（充值 2800 元），该店于 8 月初突然锁门停业，未提前公示且负责人电话无法接通，请求市场监管部门协助退费。',
    ai_asr_transcript: '【粤省事流转】市民提交健身房停业预付卡侵权投诉，附充值转账记录截图。',
    ai_nlp_suggestion: '紫金县市场监督管理局',
    assigned_dept: '紫金县市场监督管理局',
    priority: 'NORMAL',
    status: 'PENDING_DISPATCH',
    sla_deadline: '2026-08-19 12:00:00',
    satisfaction_score: null,
    created_at: '2026-08-14 10:42:00',
  },
  {
    id: 'ord-2026-003',
    order_no: 'HY12345-20260814-003',
    source_channel: 'PHONE',
    caller_name: '刘少文',
    caller_phone: '13925667788',
    caller_id_card: '441622197603155519',
    district_code: '441622',
    district_name: '龙川县',
    category_l1: '交通运输',
    category_l2: '公路养护修复',
    subject: '龙川县老隆镇通往佗城景区路段路面破损坑洼诉求',
    content:
      '反映省道某路段因重载货车通行频繁导致多处深坑路面破损，雨天积水严重存在行车安全隐患，建议公路养护部门尽快修补路面。',
    ai_asr_transcript: '【语音转写】龙川老隆往佗城方向路面坑洼破损严重，雨天行车易打滑，需修补。',
    ai_nlp_suggestion: '龙川县交通运输局公路事务中心',
    assigned_dept: '龙川县交通运输局',
    priority: 'NORMAL',
    status: 'RESOLVED',
    sla_deadline: '2026-08-12 17:00:00',
    satisfaction_score: 5,
    created_at: '2026-08-08 11:05:00',
  },
  {
    id: 'ord-2026-004',
    order_no: 'HY12345-20260815-004',
    source_channel: 'WECHAT',
    caller_name: '钟丽华',
    caller_phone: '13602398821',
    caller_id_card: '441623198812061628',
    district_code: '441623',
    district_name: '连平县',
    category_l1: '生态环保',
    category_l2: '养殖污染防治',
    subject: '连平县元善镇某养殖场污水直排影响下游农田投诉',
    content:
      '反映连平县元善镇某生猪养殖场雨后污水溢流进入下游农田与溪流，散发异味并影响灌溉用水，请求生态环境部门现场核查并督促整改。',
    ai_asr_transcript: '【微信小程序】市民上传养殖场排污口及下游农田照片 6 张。',
    ai_nlp_suggestion: '连平县生态环境局',
    assigned_dept: '连平县生态环境局',
    priority: 'URGENT',
    status: 'PROCESSING',
    sla_deadline: '2026-08-18 18:00:00',
    satisfaction_score: null,
    created_at: '2026-08-15 08:36:00',
  },
  {
    id: 'ord-2026-005',
    order_no: 'HY12345-20260815-005',
    source_channel: 'PHONE',
    caller_name: '吴伯强',
    caller_phone: '13727845612',
    caller_id_card: '441624196509230815',
    district_code: '441624',
    district_name: '和平县',
    category_l1: '卫生健康',
    category_l2: '基层医疗服务',
    subject: '和平县阳明镇卫生院门诊排队过长影响老年人就医',
    content:
      '反映和平县阳明镇卫生院高峰时段取号排队超过两小时，部分慢性病老人无法及时取药，建议优化分诊与慢病长处方服务。',
    ai_asr_transcript: '【实时语音转写·客家方言】吴伯反映卫生院排队太久，阿公阿婆拿药等到脚软，希望加开窗口。',
    ai_nlp_suggestion: '和平县卫生健康局 / 阳明镇卫生院',
    assigned_dept: '和平县卫生健康局',
    priority: 'CRITICAL',
    status: 'PENDING_DISPATCH',
    sla_deadline: '2026-08-16 12:00:00',
    satisfaction_score: null,
    created_at: '2026-08-15 14:22:00',
  },
  {
    id: 'ord-2026-006',
    order_no: 'HY12345-20260816-006',
    source_channel: 'WEB',
    caller_name: '叶晓丹',
    caller_phone: '15816670234',
    caller_id_card: '441625199503182406',
    district_code: '441625',
    district_name: '东源县',
    category_l1: '城乡建设',
    category_l2: '农村路灯管护',
    subject: '东源县仙塘镇部分自然村路灯长期不亮诉求',
    content: '反映东源县仙塘镇若干自然村路灯连续两个月不亮，夜间出行存在安全隐患，多次向镇村反映未彻底修复。',
    ai_asr_transcript: '【网上诉求】市民提交路灯位置清单及夜间照片。',
    ai_nlp_suggestion: '东源县住房和城乡建设局',
    assigned_dept: '东源县住房和城乡建设局',
    priority: 'NORMAL',
    status: 'UNDER_REVIEW',
    sla_deadline: '2026-08-20 18:00:00',
    satisfaction_score: null,
    created_at: '2026-08-16 09:10:00',
  },
  {
    id: 'ord-2026-007',
    order_no: 'HY12345-20260816-007',
    source_channel: 'PHONE',
    caller_name: '陈志明',
    caller_phone: '13902341188',
    caller_id_card: '441602197911045517',
    district_code: '441602',
    district_name: '源城区',
    category_l1: '市场监管',
    category_l2: '食品安全监管',
    subject: '源城区东埔农贸市场某摊位疑似销售过期冷冻食品',
    content: '市民在源城区东埔农贸市场购买冷冻排骨后发现包装日期模糊，怀疑临期改标，请求市场监管部门抽检并公示结果。',
    ai_asr_transcript: '【语音转写】东埔市场冻肉包装日期看不清，担心过期，请市监抽检。',
    ai_nlp_suggestion: '源城区市场监督管理局',
    assigned_dept: '源城区市场监督管理局',
    priority: 'URGENT',
    status: 'PROCESSING',
    sla_deadline: '2026-08-18 12:00:00',
    satisfaction_score: null,
    created_at: '2026-08-16 16:48:00',
  },
  {
    id: 'ord-2026-008',
    order_no: 'HY12345-20260817-008',
    source_channel: 'YUESHENGSHI',
    caller_name: '黄秋燕',
    caller_phone: '13539270018',
    caller_id_card: '441621198706152213',
    district_code: '441621',
    district_name: '紫金县',
    category_l1: '交通运输',
    category_l2: '农村客运班线',
    subject: '紫金县临江镇至县城班车临时停运影响出行',
    content: '反映紫金县临江镇至县城客运班线近一周多次临时停运且未提前告知，学生与务工人员出行受阻，申请交通运输部门协调运力。',
    ai_asr_transcript: '【粤省事】班线停运投诉，附购票截图。',
    ai_nlp_suggestion: '紫金县交通运输局',
    assigned_dept: '紫金县交通运输局',
    priority: 'NORMAL',
    status: 'PENDING_DISPATCH',
    sla_deadline: '2026-08-21 18:00:00',
    satisfaction_score: null,
    created_at: '2026-08-17 10:05:00',
  },
  {
    id: 'ord-2026-009',
    order_no: 'HY12345-20260817-009',
    source_channel: 'WECHAT',
    caller_name: '罗建华',
    caller_phone: '13631880027',
    caller_id_card: '441622196812090034',
    district_code: '441622',
    district_name: '龙川县',
    category_l1: '卫生健康',
    category_l2: '医保报销进度',
    subject: '龙川县人民医院出院医保报销进度查询与催办',
    content: '反映家属在龙川县人民医院出院后医保报销材料已提交逾 20 日仍未到账，窗口答复口径不一，申请医保部门核查进度。',
    ai_asr_transcript: '【微信】市民咨询医保报销进度，情绪焦急。',
    ai_nlp_suggestion: '龙川县医疗保障局',
    assigned_dept: '龙川县医疗保障局',
    priority: 'URGENT',
    status: 'PROCESSING',
    sla_deadline: '2026-08-19 18:00:00',
    satisfaction_score: null,
    created_at: '2026-08-17 11:40:00',
  },
  {
    id: 'ord-2026-010',
    order_no: 'HY12345-20260817-010',
    source_channel: 'PHONE',
    caller_name: '曾美珍',
    caller_phone: '13712398801',
    caller_id_card: '441623197505211642',
    district_code: '441623',
    district_name: '连平县',
    category_l1: '城乡建设',
    category_l2: '老旧小区电梯',
    subject: '连平县元善镇某老旧小区加装电梯受阻诉求',
    content: '反映连平县某老旧小区加装电梯因少数业主反对长期停滞，低层与高层矛盾突出，请求住建部门组织协调会。',
    ai_asr_transcript: '【语音转写】加装电梯卡住两个月，请政府部门出来协调。',
    ai_nlp_suggestion: '连平县住房和城乡建设局',
    assigned_dept: '连平县住房和城乡建设局',
    priority: 'NORMAL',
    status: 'UNDER_REVIEW',
    sla_deadline: '2026-08-22 18:00:00',
    satisfaction_score: null,
    created_at: '2026-08-17 15:16:00',
  },
  {
    id: 'ord-2026-011',
    order_no: 'HY12345-20260818-011',
    source_channel: 'WEB',
    caller_name: '林海波',
    caller_phone: '13826901156',
    caller_id_card: '441624198203170918',
    district_code: '441624',
    district_name: '和平县',
    category_l1: '生态环保',
    category_l2: '河道垃圾清理',
    subject: '和平县东水镇某河段漂浮垃圾与白色污染反映',
    content: '反映和平县东水镇河段汛后漂浮垃圾堆积，影响村容与下游水质，建议生态环境与属地镇街联合清漂。',
    ai_asr_transcript: '【网上诉求】上传河面垃圾航拍图。',
    ai_nlp_suggestion: '和平县生态环境局',
    assigned_dept: '和平县生态环境局',
    priority: 'LOW',
    status: 'RESOLVED',
    sla_deadline: '2026-08-15 18:00:00',
    satisfaction_score: 4,
    created_at: '2026-08-10 09:55:00',
  },
  {
    id: 'ord-2026-012',
    order_no: 'HY12345-20260818-012',
    source_channel: 'PHONE',
    caller_name: '邓小芳',
    caller_phone: '15916923340',
    caller_id_card: '441625199211083306',
    district_code: '441625',
    district_name: '东源县',
    category_l1: '市场监管',
    category_l2: '计量作弊投诉',
    subject: '东源县灯塔镇农贸市场短斤少两反复发生',
    content: '反映东源县灯塔镇农贸市场个别摊位电子秤疑似作弊，短斤少两问题反复出现，请求计量检定并现场执法。',
    ai_asr_transcript: '【实时语音转写】灯塔市场买菜总是少两，怀疑电子秤被动过手脚。',
    ai_nlp_suggestion: '东源县市场监督管理局',
    assigned_dept: '东源县市场监督管理局',
    priority: 'NORMAL',
    status: 'CLOSED',
    sla_deadline: '2026-08-13 18:00:00',
    satisfaction_score: 5,
    created_at: '2026-08-09 13:27:00',
  },
]

export const FALLBACK_LOGS = [
  {
    id: 'log-01',
    order_id: 'ord-2026-001',
    operator_id: 'u-02',
    operator_name: '陈淑珍',
    action_type: 'DISPATCH',
    from_dept: '12345热线运营中心',
    to_dept: '源城区住房和城乡建设局',
    opinion: '通过 NLP 语义模型自动关联二次供水管理职责，转派源城区住建局限期核查处置。',
    created_at: '2026-08-14 09:32:00',
  },
  {
    id: 'log-02',
    order_id: 'ord-2026-001',
    operator_id: 'u-03',
    operator_name: '黄家荣',
    action_type: 'ACCEPT',
    from_dept: '源城区住房和城乡建设局',
    to_dept: '源城区住房和城乡建设局',
    opinion: '已完成工单认领，正协调水务运维专班前往新江路现场测量末梢水压并排查二次加压泵组阀门。',
    created_at: '2026-08-14 11:08:00',
  },
]

export const FALLBACK_ALERTS = [
  {
    id: 'alt-01',
    order_id: 'ord-2026-001',
    order_no: 'HY12345-20260814-001',
    subject: '源城区新江路某住宅区夜间水压偏低影响用水反映',
    alert_type: 'YELLOW_WARNING',
    trigger_reason: '源城区夜间水压工单距办结时限不足 12 小时，二次加压泵组尚未出具书面核查结论。',
    is_rectified: 0,
    created_at: '2026-08-17 08:00:00',
  },
  {
    id: 'alt-02',
    order_id: 'ord-2026-005',
    order_no: 'HY12345-20260815-005',
    subject: '和平县阳明镇卫生院门诊排队过长影响老年人就医',
    alert_type: 'RED_SUPERVISE',
    trigger_reason: '和平县基层就医排队事项涉及老年人群体，已突破紧急工单预警阈值，启动红牌督办。',
    is_rectified: 0,
    created_at: '2026-08-16 09:12:00',
  },
  {
    id: 'alt-03',
    order_id: 'ord-2026-004',
    order_no: 'HY12345-20260815-004',
    subject: '连平县元善镇某养殖场污水直排影响下游农田投诉',
    alert_type: 'YELLOW_WARNING',
    trigger_reason: '连平县养殖污染件现场监测报告未回传，黄牌提醒承办单位加快取样检测。',
    is_rectified: 0,
    created_at: '2026-08-17 10:30:00',
  },
  {
    id: 'alt-04',
    order_id: 'ord-2026-009',
    order_no: 'HY12345-20260817-009',
    subject: '龙川县人民医院出院医保报销进度查询与催办',
    alert_type: 'YELLOW_WARNING',
    trigger_reason: '医保报销催办件即将临期，请龙川县医保局核实结算节点并书面答复。',
    is_rectified: 0,
    created_at: '2026-08-18 08:20:00',
  },
]

export const FALLBACK_CONFIGS = [
  { config_key: 'FEATURE_AI_ASR_DIALECT', config_value: 'true', category: 'FEATURE_FLAG', description: '是否开启客家方言与政务热词增强 ASR 语音识别' },
  { config_key: 'FEATURE_AI_AUTO_DISPATCH', config_value: 'true', category: 'FEATURE_FLAG', description: '是否启用 NLP 自动派单与跨部门智能会商推荐' },
  { config_key: 'FEATURE_SM4_DATA_MASKING', config_value: 'true', category: 'SECURITY', description: '是否启用国密 SM4 市民手机号与身份证实时动态脱敏' },
  { config_key: 'SLA_STANDARD_HOURS', config_value: '72', category: 'SLA', description: '常规工单标准处置时限（小时）' },
  { config_key: 'SLA_WARNING_HOURS', config_value: '12', category: 'SLA', description: '临期触发黄牌预警时限（小时）' },
]

export const HOTLINE_SESSION = {
  caller: {
    name: '李伟强',
    phone: '13827812345',
    id_card: '441602198405123311',
    district: '源城区',
    history: 2,
  },
  asr_segments: [
    '喂，你好，我系源城区新江路那边嘅住户。',
    '晚高近八点到十点，楼上水压特别细，冲凉都冲唔顺。',
    '物业话二次供水加压泵可能坏咗，但系一直冇人来睇。',
    '想请 12345 帮我转供水或者住建部门过来量下水压。',
  ],
  summary:
    '市民李伟强来电反映源城区新江路高层住宅晚高峰水压不足，疑似二次供水加压泵故障，建议派发源城区住建局/水务集团现场核查。',
  rag: [
    { title: '城镇二次供水设施管理办法（摘录）', hit: 0.93, snippet: '二次供水设施管理单位应保证正常运行，发现水压异常须在 24 小时内排查。' },
    { title: '河源市市政供水管网报修权责清单', hit: 0.88, snippet: '源城区市政供水管网及加压泵站由属地住建局会同水务集团联合处置。' },
    { title: '客家方言热词：水压 / 加压泵 / 冲凉', hit: 0.81, snippet: '方言 ASR 已将“水压特别细”“冲凉冲唔顺”映射为“水压偏低、影响生活用水”。' },
  ],
}
