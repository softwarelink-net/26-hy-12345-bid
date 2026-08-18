# 河源市12345政务服务便民热线系统智能化升级项目 (CZZB26A016CS)

> 部署域名 (Host): [https://26-hy-12345-bid.softwarelink.net/](https://26-hy-12345-bid.softwarelink.net/)  
> 项目仓库 (Repo): [https://github.com/softwarelink-net/26-hy-12345-bid](https://github.com/softwarelink-net/26-hy-12345-bid)

![控制台预览](docs/assets/dashboard-preview.png)

---

## 部署与运行说明

### 环境要求
- Node.js >= 18.0.0
- npm >= 9.0.0 或 pnpm >= 8.0.0
- Cloudflare Wrangler CLI >= 3.0.0

### 安装依赖
```bash
npm install
```

### 本地运行
```bash
# 启动本地 Vite 开发服务器
npm run dev

# 启动本地 Cloudflare Worker 模拟服务
npx wrangler dev
```

### 演示账号一览
| 账号名称 | 登录账号 | 默认密码 | 角色权限 |
| :--- | :--- | :--- | :--- |
| 数管局超管 | `admin` | `Admin@2026` | `ROLE_SUPER_ADMIN` (超级管理员) |
| 派单督办员 | `dispatcher` | `Dispatch@2026` | `ROLE_HOTLINE_DISPATCHER` (派单督办专员) |
| 职能承办员 | `handler` | `Handler@2026` | `ROLE_DEPT_HANDLER` (部门承办专员) |
| 决策分析长 | `leader` | `Leader@2026` | `ROLE_DECISION_MAKER` (决策研判领导) |

### 生产构建与部署到 Cloudflare
```bash
# 1. 前端构建与静态资源压缩打包
npm run build

# 2. 部署共享 Cloudflare Worker (allworld)
npm run deploy:worker

# 3. 同步前端构建产物至 R2 存储桶
npm run upload:r2
```

### 常用脚本一览
- `npm run dev`: 本地启动 Vite 开发服务
- `npm run build`: 前端生产构建并输出到 dist 目录
- `npm run lint`: 检查与修复 TypeScript / Vue 代码规范
- `npm run db:migrate`: 执行 Cloudflare D1 数据库结构迁移
- `npm run db:seed`: 注入 12345 智能化升级演示种子数据

### 目录结构
```text
26-hy-12345-bid/
├── docs/
│   └── assets/
│       └── dashboard-preview.png
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   │   └── GlobalStickyBanner.vue
│   │   └── layout/
│   ├── layouts/
│   │   ├── AuthLayout.vue
│   │   └── MainLayout.vue
│   ├── router/
│   │   └── index.ts
│   ├── stores/
│   ├── views/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── hotline/
│   │   ├── dispatch/
│   │   ├── order/
│   │   └── system/
│   ├── App.vue
│   └── main.ts
├── worker/
│   ├── index.ts
│   ├── router.ts
│   └── handlers/
├── schema.sql
├── wrangler.toml
├── package.json
└── README.md
```

---

## 招标公告全文

### 1. 标题
河源市12345政务服务便民热线系统智能化升级项目竞争性磋商公告

### 2. 项目发包方
河源市政务服务和数据管理局

### 3. 项目编号
CZZB26A016CS

### 4. 项目发布时间
2026-08-14 16:50

### 5. 关键词
河源市政务服务和数据管理局, 12345热线系统, 智能化升级, 政务热线, CZZB26A016CS, 广东政府采购, 智慧政务

### 6. 摘要
河源市政务服务和数据管理局发布12345政务服务便民热线系统智能化升级项目竞争性磋商公告，预算211.02万元，包含三年运维，合同履行期限为自合同签订后6个月内完成整体项目建设、系统上线，交付验收后免费提供为期三年的运行维护服务。响应文件提交截止时间为2026年8月25日09:30。

### 7. 技术要点
- **多渠道全媒体话务统一接入**：支持电话、微信小程序、粤省事等多终端诉求汇聚，毫秒级生成结构化工单。
- **NLP 智能派单与知识库实时联动**：基于政务语义图谱实现诉求自动分类、承办单位智能推荐及座席实时知识匹配。
- **全流程穿透式督办与 SLA 红黄牌预警**：建立“受理-派发-处置-答复-回访”闭环链条，自动化红黄牌预警。
- **信创国密安全与高可用架构**：敏感个人隐私数据国密级脱敏，基于极简无服务器架构支撑突发话务洪峰。

### 8. 技术创新性
- **客家方言与政务热词语音辅助模型**：优化方言与政务专用术语 ASR 识别精度，实现通话实时转写与智能填单。
- **民情态势时空感知与预警研判**：构建河源市源城区及各县域多维热点民生诉求图谱与突发群体诉求主动预警。

---

## 免责声明

1. **数据来源与合规性**：本系统展示的所有招标信息、项目背景及采购需求均来源于公开招投标平台（如中国招标投标公共服务平台、中国建设银行龙集采平台等）。系统仅用于技术方案演示、架构原型验证与演示搭建，不涉及任何商业非法抓取或数据篡改。
2. **技术实现路径**：本系统前端基于 Vue 3 + Tailwind CSS 构建，后端基于 Cloudflare Workers 极简无服务器架构，数据存储采用 Cloudflare D1 关系型数据库，完整符合分布式高可用与银企对接安全标准。
3. **保密承诺**：开发团队严格遵守保密义务，系统内示例数据均经过伪化脱敏处理（Anonymized），不包含真实患者医疗健康信息（PHI）或建行敏感金融交易数据。
4. **知识产权与巧合声明**：本系统中涉及的商标、机构名称（中国建设银行、川北医学院附属医院等）归各自合法持有人所有。演示代码与系统架构若与实际投产系统存在相似之处，纯属技术通用设计之巧合。
5. **免责条款**：本演示系统不具备实际金融扣款功能，不承担因非授权使用、不可抗力或第三方平台接口变更所导致的任何法律责任与经济损失。
