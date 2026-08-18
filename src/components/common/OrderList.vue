<script setup lang="ts">
import { CHANNEL_LABELS, PRIORITY_LABELS, STATUS_LABELS, type WorkOrder } from '@/types'

defineProps<{ items: WorkOrder[]; view: 'card' | 'table' }>()
const emit = defineEmits<{ open: [item: WorkOrder] }>()

function badgeClass(status: string) {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'badge-green'
  if (status === 'REJECTED') return 'badge-red'
  if (status === 'PENDING_DISPATCH') return 'badge-yellow'
  return 'badge-blue'
}

function slaClass(badge?: string) {
  if (badge === 'RED') return 'badge-red'
  if (badge === 'YELLOW') return 'badge-yellow'
  return 'badge-green'
}
</script>

<template>
  <div v-if="view === 'card'" class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
    <article
      v-for="item in items"
      :key="item.id"
      class="panel cursor-pointer p-4 transition hover:border-amber-400/40"
      @click="emit('open', item)"
    >
      <div class="flex items-start justify-between gap-2">
        <p class="font-mono text-[11px] text-blue-300">{{ item.order_no }}</p>
        <span :class="badgeClass(item.status)">{{ STATUS_LABELS[item.status] || item.status }}</span>
      </div>
      <h3 class="mt-2 line-clamp-2 text-sm font-medium text-slate-100">{{ item.subject }}</h3>
      <p class="mt-2 text-xs text-slate-400">
        {{ item.district_name }} · {{ CHANNEL_LABELS[item.source_channel] || item.source_channel }} ·
        {{ item.category_l1 }}
      </p>
      <p class="mt-1 text-xs text-slate-500">市民 {{ item.caller_name }} · {{ item.caller_phone }}</p>
      <div class="mt-3 flex items-center justify-between text-[11px]">
        <span :class="slaClass(item.sla_badge)">SLA {{ item.sla_deadline }}</span>
        <span class="text-amber-300">{{ PRIORITY_LABELS[item.priority] || item.priority }}</span>
      </div>
    </article>
  </div>

  <div v-else class="panel overflow-x-auto">
    <table class="min-w-full text-left text-sm">
      <thead class="text-xs text-slate-400">
        <tr>
          <th class="px-3 py-2">工单号</th>
          <th class="px-3 py-2">主题</th>
          <th class="px-3 py-2">区县 / 渠道</th>
          <th class="px-3 py-2">状态</th>
          <th class="px-3 py-2">承办单位</th>
          <th class="px-3 py-2">SLA</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="item in items"
          :key="item.id"
          class="cursor-pointer border-t border-blue-900/50 hover:bg-blue-950/40"
          @click="emit('open', item)"
        >
          <td class="px-3 py-2 font-mono text-xs text-blue-300">{{ item.order_no }}</td>
          <td class="max-w-sm truncate px-3 py-2">{{ item.subject }}</td>
          <td class="px-3 py-2 text-xs">{{ item.district_name }} · {{ CHANNEL_LABELS[item.source_channel] }}</td>
          <td class="px-3 py-2"><span :class="badgeClass(item.status)">{{ STATUS_LABELS[item.status] }}</span></td>
          <td class="px-3 py-2 text-xs">{{ item.assigned_dept || '待派单' }}</td>
          <td class="px-3 py-2"><span :class="slaClass(item.sla_badge)">{{ item.sla_deadline }}</span></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
