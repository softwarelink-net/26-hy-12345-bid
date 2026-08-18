<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import type { EChartsCoreOption } from 'echarts/core'
import { fetchDashboard } from '@/composables/useApi'
import { useAppStore } from '@/stores/app'
import { CHANNEL_LABELS } from '@/types'

const BaseChart = defineAsyncComponent(() => import('@/components/charts/BaseChart.vue'))
const app = useAppStore()
const dash = ref<Record<string, unknown> | null>(null)
const loading = ref(true)

const kpis = computed(() => (dash.value?.kpis || {}) as Record<string, number>)
const heatmap = computed(
  () => (dash.value?.heatmap || []) as Array<{ name: string; left: string; top: string; count: number; urgent: number }>,
)
const alerts = computed(() => (dash.value?.alerts || []) as Array<Record<string, string>>)
const latest = computed(() => (dash.value?.latest || []) as Array<Record<string, string>>)
const byCategory = computed(() => (dash.value?.byCategory || []) as Array<{ name: string; value: number }>)
const hourly = computed(() => (dash.value?.hourly || []) as Array<{ h: string; n: number }>)

const roseOption = computed<EChartsCoreOption>(() => ({
  backgroundColor: 'transparent',
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, textStyle: { color: '#94a3b8' } },
  series: [
    {
      type: 'pie',
      roseType: 'area',
      radius: ['18%', '68%'],
      data: byCategory.value.map((d) => ({ name: d.name, value: d.value })),
      label: { color: '#e2e8f0' },
      color: ['#1d4ed8', '#c9a227', '#b91c1c', '#0f766e', '#7c3aed'],
    },
  ],
}))

const slaOption = computed<EChartsCoreOption>(() => {
  const rate = kpis.value.slaRate || 0
  return {
    backgroundColor: 'transparent',
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        pointer: { show: true, length: '62%', width: 4 },
        axisLine: {
          lineStyle: {
            width: 14,
            color: [
              [0.7, '#7f1d1d'],
              [0.9, '#c9a227'],
              [1, '#0f766e'],
            ],
          },
        },
        axisTick: { show: false },
        splitLine: { length: 10, lineStyle: { color: '#334155' } },
        axisLabel: { color: '#64748b', fontSize: 10 },
        detail: { valueAnimation: true, formatter: '{value}%', color: '#fcd34d', fontSize: 20, offsetCenter: [0, '70%'] },
        title: { offsetCenter: [0, '92%'], color: '#94a3b8', fontSize: 12 },
        data: [{ value: rate, name: 'SLA 达标率' }],
      },
    ],
  }
})

const hourlyOption = computed<EChartsCoreOption>(() => ({
  backgroundColor: 'transparent',
  tooltip: { trigger: 'axis' },
  grid: { left: 36, right: 16, top: 24, bottom: 24 },
  xAxis: { type: 'category', data: hourly.value.map((d) => d.h), axisLabel: { color: '#64748b', interval: 3 } },
  yAxis: { type: 'value', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#1e3a8a' } } },
  series: [
    {
      name: '呼入量',
      type: 'line',
      data: hourly.value.map((d) => d.n),
      smooth: true,
      areaStyle: { color: 'rgba(37, 99, 235, 0.18)' },
      itemStyle: { color: '#38bdf8' },
    },
  ],
}))

function heatSize(count: number) {
  return `${Math.max(12, Math.min(32, 10 + count * 5))}px`
}

async function load() {
  loading.value = true
  try {
    const res = await fetchDashboard()
    dash.value = res.data
    const k = (res.data.kpis || {}) as Record<string, number>
    app.queueCount = k.queue || 6
    app.alertCount = (k.redAlerts || 0) + (k.yellowAlerts || 0)
  } finally {
    loading.value = false
  }
}

async function toggle(key: string) {
  try {
    await app.setFlag(key, !app.flag(key))
    await load()
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '无权调整 Feature Flag')
  }
}

onMounted(async () => {
  await app.loadConfigs()
  await load()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-xl font-semibold text-slate-100">河源市民情民意态势感知大屏</h1>
        <p class="mt-1 text-sm text-slate-400">源城及五县热力 · 高频民生聚类 · 红黄牌预警雷达</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <button class="btn-ghost" @click="toggle('FEATURE_AI_ASR_DIALECT')">
          方言 ASR：{{ app.flag('FEATURE_AI_ASR_DIALECT') ? '开' : '关' }}
        </button>
        <button class="btn-ghost" @click="toggle('FEATURE_AI_AUTO_DISPATCH')">
          自动派单：{{ app.flag('FEATURE_AI_AUTO_DISPATCH') ? '开' : '关' }}
        </button>
        <button class="btn-ghost" @click="toggle('FEATURE_SM4_DATA_MASKING')">
          国密脱敏：{{ app.flag('FEATURE_SM4_DATA_MASKING') ? '开' : '关' }}
        </button>
      </div>
    </div>

    <section class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article class="panel p-4">
        <p class="label-muted">诉求总量</p>
        <p class="stat-value mt-1">{{ kpis.total || 0 }}</p>
        <p class="mt-1 text-xs text-slate-500">待派单 {{ kpis.pending || 0 }} · 处置中 {{ kpis.processing || 0 }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">办结率 / SLA</p>
        <p class="stat-value mt-1">{{ kpis.slaRate || 0 }}%</p>
        <p class="mt-1 text-xs text-slate-500">超期 {{ kpis.overdue || 0 }} 件 · 满意度 {{ kpis.satisfaction || 0 }}%</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">红牌督办</p>
        <p class="mt-1 font-mono text-2xl font-semibold text-rose-300">{{ kpis.redAlerts || 0 }}</p>
        <p class="mt-1 text-xs text-slate-500">黄牌 {{ kpis.yellowAlerts || 0 }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">已办结 / 归档</p>
        <p class="stat-value mt-1">{{ kpis.resolved || 0 }}</p>
        <p class="mt-1 text-xs text-slate-500">回访评价双向追溯中</p>
      </article>
    </section>

    <section class="grid gap-4 xl:grid-cols-5">
      <article class="panel relative overflow-hidden p-4 xl:col-span-3">
        <p class="panel-header !border-0 !px-0 !pt-0">河源市一区五县诉求热力图</p>
        <div class="relative mt-2 h-[340px] rounded-md bg-gradient-to-br from-gov-950 via-blue-950 to-slate-950">
          <div class="absolute inset-8 rounded-[40%] border border-blue-900/40" />
          <div class="absolute inset-16 rounded-[40%] border border-blue-900/20" />
          <p class="absolute left-1/2 top-3 -translate-x-1/2 text-[10px] tracking-[0.4em] text-blue-300/60">HEYUAN · 4416</p>
          <div
            v-for="n in heatmap"
            :key="n.name"
            class="absolute -translate-x-1/2 -translate-y-1/2 cursor-default"
            :style="{ left: n.left, top: n.top }"
          >
            <span
              class="block rounded-full"
              :class="n.urgent ? 'bg-rose-500 shadow-[0_0_16px_#f43f5e]' : 'bg-amber-400 shadow-[0_0_12px_#c9a227]'"
              :style="{ width: heatSize(n.count), height: heatSize(n.count) }"
            />
            <p class="mt-1 whitespace-nowrap text-[10px] text-slate-200">{{ n.name }} · {{ n.count }}</p>
          </div>
        </div>
      </article>

      <article class="panel p-4 xl:col-span-2">
        <p class="panel-header !border-0 !px-0 !pt-0">高频民生诉求分类（玫瑰图）</p>
        <div class="h-[320px]"><BaseChart :option="roseOption" /></div>
      </article>
    </section>

    <section class="grid gap-4 lg:grid-cols-2">
      <article class="panel p-4">
        <p class="panel-header !border-0 !px-0 !pt-0">24 小时话务呼入量趋势</p>
        <div class="h-[240px]"><BaseChart :option="hourlyOption" /></div>
      </article>
      <article class="panel p-4">
        <p class="panel-header !border-0 !px-0 !pt-0">SLA 达标履约率仪表盘</p>
        <div class="h-[240px]"><BaseChart :option="slaOption" /></div>
      </article>
    </section>

    <section class="grid gap-4 lg:grid-cols-2">
      <article class="panel overflow-hidden">
        <p class="panel-header">红黄牌督办滚动预警</p>
        <div class="max-h-56 space-y-2 overflow-auto p-3">
          <div
            v-for="a in alerts"
            :key="a.id"
            class="rounded-md border px-3 py-2 text-xs"
            :class="a.alert_type === 'RED_SUPERVISE' ? 'border-rose-500/40 bg-rose-500/10 text-rose-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-200'"
          >
            <p class="font-medium">{{ a.alert_type === 'RED_SUPERVISE' ? '红牌' : '黄牌' }} · {{ a.subject || a.order_id }}</p>
            <p class="mt-1 text-slate-300">{{ a.trigger_reason }}</p>
          </div>
        </div>
      </article>
      <article class="panel overflow-hidden">
        <p class="panel-header">最新工单</p>
        <ul class="divide-y divide-blue-900/50 text-sm">
          <li v-for="p in latest" :key="p.id" class="px-4 py-2">
            <p class="truncate text-slate-200">{{ p.subject }}</p>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ p.district_name }} · {{ CHANNEL_LABELS[p.source_channel] || p.source_channel }} · {{ p.status }}
            </p>
          </li>
        </ul>
      </article>
    </section>
    <p v-if="loading" class="text-center text-xs text-slate-500">态势数据刷新中…</p>
  </div>
</template>
