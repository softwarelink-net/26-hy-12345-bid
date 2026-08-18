-- 1. 用户与座席表 (Users & Agents)
CREATE TABLE IF NOT EXISTS hy12345_users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    department TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('ROLE_SUPER_ADMIN', 'ROLE_HOTLINE_DISPATCHER', 'ROLE_DEPT_HANDLER', 'ROLE_DECISION_MAKER')),
    phone TEXT,
    agent_status TEXT DEFAULT 'IDLE' CHECK(agent_status IN ('IDLE', 'BUSY', 'AFTER_CALL_WORK', 'OFFLINE')),
    status INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. 系统配置与 Feature Flags (System Configs)
CREATE TABLE IF NOT EXISTS hy12345_system_configs (
    config_key TEXT PRIMARY KEY,
    config_value TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. 12345 工单主表 (Work Orders)
CREATE TABLE IF NOT EXISTS hy12345_orders (
    id TEXT PRIMARY KEY,
    order_no TEXT NOT NULL UNIQUE,
    source_channel TEXT NOT NULL CHECK(source_channel IN ('PHONE', 'WECHAT', 'YUESHENGSHI', 'WEB')),
    caller_name TEXT NOT NULL,
    caller_phone TEXT NOT NULL,
    caller_id_card TEXT NOT NULL,
    district_code TEXT NOT NULL,
    district_name TEXT NOT NULL,
    category_l1 TEXT NOT NULL,
    category_l2 TEXT NOT NULL,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    ai_asr_transcript TEXT,
    ai_nlp_suggestion TEXT,
    assigned_dept TEXT,
    priority TEXT DEFAULT 'NORMAL' CHECK(priority IN ('LOW', 'NORMAL', 'URGENT', 'CRITICAL')),
    status TEXT DEFAULT 'PENDING_DISPATCH' CHECK(status IN ('PENDING_DISPATCH', 'PROCESSING', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED', 'REJECTED')),
    sla_deadline DATETIME NOT NULL,
    satisfaction_score INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. 工单流转与处置日志表 (Workflow Logs)
CREATE TABLE IF NOT EXISTS hy12345_workflow_logs (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    operator_id TEXT NOT NULL,
    operator_name TEXT NOT NULL,
    action_type TEXT NOT NULL,
    from_dept TEXT,
    to_dept TEXT,
    opinion TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES hy12345_orders(id)
);

-- 5. 督查督办与 SLA 红黄牌预警表 (Supervision Alerts)
CREATE TABLE IF NOT EXISTS hy12345_alerts (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    alert_type TEXT NOT NULL CHECK(alert_type IN ('YELLOW_WARNING', 'RED_SUPERVISE')),
    trigger_reason TEXT NOT NULL,
    is_rectified INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES hy12345_orders(id)
);

-- 6. 信创安全审计日志表 (Security Audit Logs)
CREATE TABLE IF NOT EXISTS hy12345_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    username TEXT,
    action_name TEXT NOT NULL,
    ip_address TEXT,
    request_uri TEXT,
    request_method TEXT,
    status_code INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 种子数据初始化 (Seed Data)
-- ==============================================================================

INSERT OR REPLACE INTO hy12345_users (id, username, password_hash, full_name, department, role, phone, agent_status) VALUES
('u-01', 'admin', 'e10adc3949ba59abbe56e057f20f883e', '系统管理员', '河源市政务服务和数据管理局', 'ROLE_SUPER_ADMIN', '13827880001', 'IDLE'),
('u-02', 'dispatcher', 'e10adc3949ba59abbe56e057f20f883e', '陈淑珍', '河源市12345热线运营中心', 'ROLE_HOTLINE_DISPATCHER', '13827880002', 'BUSY'),
('u-03', 'handler', 'e10adc3949ba59abbe56e057f20f883e', '黄家荣', '河源市源城区住房和城乡建设局', 'ROLE_DEPT_HANDLER', '13827880003', 'IDLE'),
('u-04', 'leader', 'e10adc3949ba59abbe56e057f20f883e', '张主任', '河源市政务服务和数据管理局领导班子', 'ROLE_DECISION_MAKER', '13827880004', 'IDLE');

INSERT OR REPLACE INTO hy12345_system_configs (config_key, config_value, category, description) VALUES
('FEATURE_AI_ASR_DIALECT', 'true', 'FEATURE_FLAG', '是否开启客家方言与政务热词增强 ASR 语音识别'),
('FEATURE_AI_AUTO_DISPATCH', 'true', 'FEATURE_FLAG', '是否启用 NLP 自动派单与跨部门智能会商推荐'),
('FEATURE_SM4_DATA_MASKING', 'true', 'SECURITY', '是否启用国密 SM4 市民手机号与身份证实时动态脱敏'),
('SLA_STANDARD_HOURS', '72', 'SLA', '常规工单标准处置时限（小时）'),
('SLA_WARNING_HOURS', '12', 'SLA', '临期触发黄牌预警时限（小时）');

INSERT OR REPLACE INTO hy12345_orders (id, order_no, source_channel, caller_name, caller_phone, caller_id_card, district_code, district_name, category_l1, category_l2, subject, content, ai_asr_transcript, ai_nlp_suggestion, assigned_dept, priority, status, sla_deadline, satisfaction_score, created_at) VALUES
('ord-2026-001', 'HY12345-20260814-001', 'PHONE', '李伟强', '13827812345', '441602198405123311', '441602', '源城区', '城乡建设', '市政供水管网', '源城区新江路某住宅区夜间水压偏低影响用水反映', '反映源城区新江路高层住宅在晚高峰时段（20:00-22:00）水压严重不足，多次向物业反映未果，申请市政供水部门核查二次供水加压泵站运行情况。', '【实时语音转写】市民李先生来电反映源城区新江路高层住宅夜间水压不足，疑似二次供水加压泵故障，请求排查。', '源城区住房和城乡建设局 / 水务集团', '源城区住房和城乡建设局', 'URGENT', 'PROCESSING', '2026-08-17 18:00:00', NULL, '2026-08-14 09:18:00'),
('ord-2026-002', 'HY12345-20260814-002', 'YUESHENGSHI', '张美玲', '13500223344', '441621199108204422', '441621', '紫金县', '市场监管', '预付卡消费维权', '紫金县城某健身中心停业未退还会员卡余额投诉', '在紫金县乌石镇某健身房办理两年期会员卡（充值 2800 元），该店于 8 月初突然锁门停业，未提前公示且负责人电话无法接通，请求市场监管部门协助退费。', '【粤省事流转】市民提交健身房停业预付卡侵权投诉，附充值转账记录截图。', '紫金县市场监督管理局', '紫金县市场监督管理局', 'NORMAL', 'PENDING_DISPATCH', '2026-08-19 12:00:00', NULL, '2026-08-14 10:42:00'),
('ord-2026-003', 'HY12345-20260814-003', 'PHONE', '刘少文', '13925667788', '441622197603155519', '441622', '龙川县', '交通运输', '公路养护修复', '龙川县老隆镇通往佗城景区路段路面破损坑洼诉求', '反映省道某路段因重载货车通行频繁导致多处深坑路面破损，雨天积水严重存在行车安全隐患，建议公路养护部门尽快修补路面。', '【语音转写】龙川老隆往佗城方向路面坑洼破损严重，雨天行车易打滑，需修补。', '龙川县交通运输局公路事务中心', '龙川县交通运输局', 'NORMAL', 'RESOLVED', '2026-08-12 17:00:00', 5, '2026-08-08 11:05:00'),
('ord-2026-004', 'HY12345-20260815-004', 'WECHAT', '钟丽华', '13602398821', '441623198812061628', '441623', '连平县', '生态环保', '养殖污染防治', '连平县元善镇某养殖场污水直排影响下游农田投诉', '反映连平县元善镇某生猪养殖场雨后污水溢流进入下游农田与溪流，散发异味并影响灌溉用水，请求生态环境部门现场核查并督促整改。', '【微信小程序】市民上传养殖场排污口及下游农田照片 6 张，描述客家话口音较重，已启用方言增强 ASR。', '连平县生态环境局', '连平县生态环境局', 'URGENT', 'PROCESSING', '2026-08-18 18:00:00', NULL, '2026-08-15 08:36:00'),
('ord-2026-005', 'HY12345-20260815-005', 'PHONE', '吴伯强', '13727845612', '441624196509230815', '441624', '和平县', '卫生健康', '基层医疗服务', '和平县阳明镇卫生院门诊排队过长影响老年人就医', '反映和平县阳明镇卫生院高峰时段取号排队超过两小时，部分慢性病老人无法及时取药，建议优化分诊与慢病长处方服务。', '【实时语音转写·客家方言】吴伯反映卫生院排队太久，阿公阿婆拿药等到脚软，希望加开窗口。', '和平县卫生健康局 / 阳明镇卫生院', '和平县卫生健康局', 'CRITICAL', 'PENDING_DISPATCH', '2026-08-16 12:00:00', NULL, '2026-08-15 14:22:00'),
('ord-2026-006', 'HY12345-20260816-006', 'WEB', '叶晓丹', '15816670234', '441625199503182406', '441625', '东源县', '城乡建设', '农村路灯管护', '东源县仙塘镇部分自然村路灯长期不亮诉求', '反映东源县仙塘镇若干自然村路灯连续两个月不亮，夜间出行存在安全隐患，多次向镇村反映未彻底修复。', '【网上诉求】市民提交路灯位置清单及夜间照片。', '东源县住房和城乡建设局', '东源县住房和城乡建设局', 'NORMAL', 'UNDER_REVIEW', '2026-08-20 18:00:00', NULL, '2026-08-16 09:10:00'),
('ord-2026-007', 'HY12345-20260816-007', 'PHONE', '陈志明', '13902341188', '441602197911045517', '441602', '源城区', '市场监管', '食品安全监管', '源城区东埔农贸市场某摊位疑似销售过期冷冻食品', '市民在源城区东埔农贸市场购买冷冻排骨后发现包装日期模糊，怀疑临期改标，请求市场监管部门抽检并公示结果。', '【语音转写】东埔市场冻肉包装日期看不清，担心过期，请市监抽检。', '源城区市场监督管理局', '源城区市场监督管理局', 'URGENT', 'PROCESSING', '2026-08-18 12:00:00', NULL, '2026-08-16 16:48:00'),
('ord-2026-008', 'HY12345-20260817-008', 'YUESHENGSHI', '黄秋燕', '13539270018', '441621198706152213', '441621', '紫金县', '交通运输', '农村客运班线', '紫金县临江镇至县城班车临时停运影响出行', '反映紫金县临江镇至县城客运班线近一周多次临时停运且未提前告知，学生与务工人员出行受阻，申请交通运输部门协调运力。', '【粤省事】班线停运投诉，附购票截图。', '紫金县交通运输局', '紫金县交通运输局', 'NORMAL', 'PENDING_DISPATCH', '2026-08-21 18:00:00', NULL, '2026-08-17 10:05:00'),
('ord-2026-009', 'HY12345-20260817-009', 'WECHAT', '罗建华', '13631880027', '441622196812090034', '441622', '龙川县', '卫生健康', '医保报销进度', '龙川县人民医院出院医保报销进度查询与催办', '反映家属在龙川县人民医院出院后医保报销材料已提交逾 20 日仍未到账，窗口答复口径不一，申请医保部门核查进度。', '【微信】市民咨询医保报销进度，情绪焦急。', '龙川县医疗保障局', '龙川县医疗保障局', 'URGENT', 'PROCESSING', '2026-08-19 18:00:00', NULL, '2026-08-17 11:40:00'),
('ord-2026-010', 'HY12345-20260817-010', 'PHONE', '曾美珍', '13712398801', '441623197505211642', '441623', '连平县', '城乡建设', '老旧小区电梯', '连平县元善镇某老旧小区加装电梯受阻诉求', '反映连平县某老旧小区加装电梯因少数业主反对长期停滞，低层与高层矛盾突出，请求住建部门组织协调会。', '【语音转写】加装电梯卡住两个月，请政府部门出来协调。', '连平县住房和城乡建设局', '连平县住房和城乡建设局', 'NORMAL', 'UNDER_REVIEW', '2026-08-22 18:00:00', NULL, '2026-08-17 15:16:00'),
('ord-2026-011', 'HY12345-20260818-011', 'WEB', '林海波', '13826901156', '441624198203170918', '441624', '和平县', '生态环保', '河道垃圾清理', '和平县东水镇某河段漂浮垃圾与白色污染反映', '反映和平县东水镇河段汛后漂浮垃圾堆积，影响村容与下游水质，建议生态环境与属地镇街联合清漂。', '【网上诉求】上传河面垃圾航拍图。', '和平县生态环境局', '和平县生态环境局', 'LOW', 'RESOLVED', '2026-08-15 18:00:00', 4, '2026-08-10 09:55:00'),
('ord-2026-012', 'HY12345-20260818-012', 'PHONE', '邓小芳', '15916923340', '441625199211083306', '441625', '东源县', '市场监管', '计量作弊投诉', '东源县灯塔镇农贸市场短斤少两反复发生', '反映东源县灯塔镇农贸市场个别摊位电子秤疑似作弊，短斤少两问题反复出现，请求计量检定并现场执法。', '【实时语音转写】灯塔市场买菜总是少两，怀疑电子秤被动过手脚。', '东源县市场监督管理局', '东源县市场监督管理局', 'NORMAL', 'CLOSED', '2026-08-13 18:00:00', 5, '2026-08-09 13:27:00');

INSERT OR REPLACE INTO hy12345_workflow_logs (id, order_id, operator_id, operator_name, action_type, from_dept, to_dept, opinion, created_at) VALUES
('log-01', 'ord-2026-001', 'u-02', '陈淑珍', 'DISPATCH', '12345热线运营中心', '源城区住房和城乡建设局', '通过 NLP 语义模型自动关联二次供水管理职责，转派源城区住建局限期核查处置。', '2026-08-14 09:32:00'),
('log-02', 'ord-2026-001', 'u-03', '黄家荣', 'ACCEPT', '源城区住房和城乡建设局', '源城区住房和城乡建设局', '已完成工单认领，正协调水务运维专班前往新江路现场测量末梢水压并排查二次加压泵组阀门。', '2026-08-14 11:08:00'),
('log-03', 'ord-2026-003', 'u-02', '陈淑珍', 'DISPATCH', '12345热线运营中心', '龙川县交通运输局', '公路养护事项权责清晰，派发龙川县交通运输局公路事务中心。', '2026-08-08 11:20:00'),
('log-04', 'ord-2026-003', 'u-02', '陈淑珍', 'COMPLETE', '龙川县交通运输局', '龙川县交通运输局', '坑槽已冷补应急处置，计划 8 月中旬安排铣刨罩面，市民回访满意。', '2026-08-12 16:40:00'),
('log-05', 'ord-2026-004', 'u-02', '陈淑珍', 'SUPERVISE', '12345热线运营中心', '连平县生态环境局', '养殖污染涉及农田灌溉水源，临近 SLA 触发黄牌，请 24 小时内反馈现场监测安排。', '2026-08-17 09:00:00'),
('log-06', 'ord-2026-005', 'u-02', '陈淑珍', 'CREATE', '12345热线运营中心', '12345热线运营中心', '客家方言 ASR 识别完成，智能摘要已生成，待派单至和平县卫健局。', '2026-08-15 14:25:00');

INSERT OR REPLACE INTO hy12345_alerts (id, order_id, alert_type, trigger_reason, is_rectified, created_at) VALUES
('alt-01', 'ord-2026-001', 'YELLOW_WARNING', '源城区夜间水压工单距办结时限不足 12 小时，二次加压泵组尚未出具书面核查结论。', 0, '2026-08-17 08:00:00'),
('alt-02', 'ord-2026-005', 'RED_SUPERVISE', '和平县基层就医排队事项涉及老年人群体，已突破紧急工单预警阈值，启动红牌督办。', 0, '2026-08-16 09:12:00'),
('alt-03', 'ord-2026-004', 'YELLOW_WARNING', '连平县养殖污染件现场监测报告未回传，黄牌提醒承办单位加快取样检测。', 0, '2026-08-17 10:30:00'),
('alt-04', 'ord-2026-009', 'YELLOW_WARNING', '医保报销催办件即将临期，请龙川县医保局核实结算节点并书面答复。', 0, '2026-08-18 08:20:00');

INSERT OR REPLACE INTO hy12345_audit_logs (id, user_id, username, action_name, ip_address, request_uri, request_method, status_code, created_at) VALUES
('aud-01', 'u-02', 'dispatcher', 'LOGIN', '183.62.10.18', '/api/auth/login', 'POST', 200, '2026-08-18 08:01:12'),
('aud-02', 'u-02', 'dispatcher', 'LIST_ORDERS', '183.62.10.18', '/api/orders', 'GET', 200, '2026-08-18 08:02:40'),
('aud-03', 'u-01', 'admin', 'UPDATE_CONFIG', '113.108.22.9', '/api/system/configs', 'POST', 200, '2026-08-18 09:15:03');
