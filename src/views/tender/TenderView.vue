<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { fetchTender } from '@/composables/useApi'

const tender = ref<Record<string, unknown> | null>(null)
let timer: number | null = null
const countdown = computed(() => (tender.value?.countdown || {}) as Record<string, number | boolean>)
const tech = computed(() => (Array.isArray(tender.value?.tech_points) ? tender.value?.tech_points : []) as string[])
const innov = computed(() => (Array.isArray(tender.value?.innovation) ? tender.value?.innovation : []) as string[])
const ca = computed(() => (Array.isArray(tender.value?.ca_guide) ? tender.value?.ca_guide : []) as string[])

const fallback = {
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

async function load() {
  try {
    const res = await fetchTender()
    tender.value = res.data
  } catch {
    tender.value = { ...fallback }
  }
}

function tick() {
  const deadline = String(tender.value?.deadline || fallback.deadline)
  const end = new Date(deadline.replace(' ', 'T') + '+08:00').getTime()
  const diff = Math.max(0, end - Date.now())
  if (tender.value) {
    tender.value.countdown = {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      expired: diff <= 0,
    }
  }
}

onMounted(async () => {
  await load()
  tick()
  timer = window.setInterval(tick, 1000)
})
onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="space-y-5">
    <div class="panel flex flex-wrap items-center justify-between gap-4 p-4">
      <div>
        <p class="label-muted">响应文件提交截止倒计时</p>
        <p class="font-mono text-2xl text-amber-300">
          {{ countdown.days ?? 0 }}天
          {{ String(countdown.hours ?? 0).padStart(2, '0') }}:{{ String(countdown.minutes ?? 0).padStart(2, '0') }}:{{
            String(countdown.seconds ?? 0).padStart(2, '0')
          }}
        </p>
      </div>
      <div class="text-right">
        <p class="text-xs text-slate-400">采购预算</p>
        <p class="stat-value">¥{{ Number(tender?.budget || 2110200).toLocaleString() }}</p>
        <p class="text-xs text-slate-500">{{ tender?.period || fallback.period }}</p>
      </div>
    </div>

    <section class="grid gap-3 md:grid-cols-2">
      <article class="panel p-4 md:col-span-2">
        <p class="label-muted">1. 标题</p>
        <p class="mt-2 text-sm leading-relaxed text-slate-200">{{ tender?.title }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">2. 项目发包方</p>
        <p class="mt-2 text-sm text-slate-200">{{ tender?.issuer }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">3. 项目编号</p>
        <p class="mt-2 font-mono text-sm text-amber-300">{{ tender?.project_no }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">4. 项目发布时间</p>
        <p class="mt-2 text-sm text-slate-200">{{ tender?.publish_time }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">5. 关键词</p>
        <p class="mt-2 text-sm leading-relaxed text-slate-200">{{ tender?.keywords }}</p>
      </article>
      <article class="panel p-4 md:col-span-2">
        <p class="label-muted">6. 摘要</p>
        <p class="mt-2 text-sm leading-relaxed text-slate-200">{{ tender?.summary }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">7. 技术要点</p>
        <ul class="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-slate-200">
          <li v-for="(t, i) in tech" :key="i">{{ t }}</li>
        </ul>
      </article>
      <article class="panel p-4">
        <p class="label-muted">8. 技术创新性</p>
        <ul class="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-slate-200">
          <li v-for="(t, i) in innov" :key="i">{{ t }}</li>
        </ul>
      </article>
    </section>

    <section class="panel p-4">
      <p class="label-muted">CA 办理及电子标书下载指引</p>
      <ol class="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-200">
        <li v-for="(t, i) in ca" :key="i">{{ t }}</li>
      </ol>
      <div class="mt-4 flex flex-wrap gap-2">
        <a class="btn-gold" href="https://gdgpo.czt.gd.gov.cn/" target="_blank" rel="noopener noreferrer">进入广东政府采购平台</a>
        <a class="btn-ghost" href="/tender">下载磋商文件（演示）</a>
      </div>
    </section>
  </div>
</template>
