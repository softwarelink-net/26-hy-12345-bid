export type Role =
  | 'ROLE_SUPER_ADMIN'
  | 'ROLE_HOTLINE_DISPATCHER'
  | 'ROLE_DEPT_HANDLER'
  | 'ROLE_DECISION_MAKER'

export const ALL_ROLES: Role[] = [
  'ROLE_SUPER_ADMIN',
  'ROLE_HOTLINE_DISPATCHER',
  'ROLE_DEPT_HANDLER',
  'ROLE_DECISION_MAKER',
]

export const ROLE_LABELS: Record<Role, string> = {
  ROLE_SUPER_ADMIN: '市政数局系统总管',
  ROLE_HOTLINE_DISPATCHER: '12345 派单督办专员',
  ROLE_DEPT_HANDLER: '职能部门承办专员',
  ROLE_DECISION_MAKER: '局领导 / 研判专家',
}

export interface AuthUser {
  id: string
  username: string
  full_name: string
  department: string
  role: Role
  phone?: string
  agent_status?: string
}

export interface WorkOrder {
  id: string
  order_no: string
  source_channel: 'PHONE' | 'WECHAT' | 'YUESHENGSHI' | 'WEB' | string
  caller_name: string
  caller_phone: string
  caller_id_card: string
  district_code: string
  district_name: string
  category_l1: string
  category_l2: string
  subject: string
  content: string
  ai_asr_transcript?: string | null
  ai_nlp_suggestion?: string | null
  assigned_dept?: string | null
  priority: string
  status: string
  sla_deadline: string
  satisfaction_score?: number | null
  sla_badge?: 'RED' | 'YELLOW' | 'GREEN'
  created_at?: string
}

export interface WorkflowLog {
  id: string
  order_id: string
  operator_id: string
  operator_name: string
  action_type: string
  from_dept?: string
  to_dept?: string
  opinion?: string
  created_at: string
}

export interface SystemConfig {
  config_key: string
  config_value: string
  category: string
  description?: string
}

export interface AlertItem {
  id: string
  order_id: string
  order_no?: string
  subject?: string
  alert_type: 'YELLOW_WARNING' | 'RED_SUPERVISE' | string
  trigger_reason: string
  is_rectified: number
  created_at: string
}

export const CHANNEL_LABELS: Record<string, string> = {
  PHONE: '12345 来电',
  WECHAT: '微信小程序',
  YUESHENGSHI: '粤省事',
  WEB: '网上诉求',
}

export const STATUS_LABELS: Record<string, string> = {
  PENDING_DISPATCH: '待派单',
  PROCESSING: '处置中',
  UNDER_REVIEW: '审核中',
  RESOLVED: '已办结',
  CLOSED: '已归档',
  REJECTED: '已退单',
}

export const PRIORITY_LABELS: Record<string, string> = {
  LOW: '一般',
  NORMAL: '正常',
  URGENT: '紧急',
  CRITICAL: '特别重大',
}

export const ACTION_LABELS: Record<string, string> = {
  CREATE: '受理建单',
  DISPATCH: '智能派单',
  TRANSFER: '转派交办',
  ACCEPT: '认领承办',
  COMPLETE: '办结答复',
  REJECT: '退单仲裁',
  SUPERVISE: '红黄牌督办',
  CONSULT: '跨部门会商',
}

export const DISTRICTS = [
  { code: '441602', name: '源城区' },
  { code: '441621', name: '紫金县' },
  { code: '441622', name: '龙川县' },
  { code: '441623', name: '连平县' },
  { code: '441624', name: '和平县' },
  { code: '441625', name: '东源县' },
]

export const CATEGORIES = ['城乡建设', '市场监管', '交通运输', '生态环保', '卫生健康']
