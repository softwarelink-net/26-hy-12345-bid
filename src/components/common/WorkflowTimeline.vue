<script setup lang="ts">
import { ACTION_LABELS, type WorkflowLog } from '@/types'

defineProps<{ logs: WorkflowLog[] }>()
</script>

<template>
  <ol class="relative space-y-4 border-l border-blue-800 pl-5">
    <li v-for="log in logs" :key="log.id" class="relative">
      <span class="absolute -left-[27px] mt-1 h-3 w-3 rounded-full border-2 border-gov-950 bg-amber-400" />
      <p class="text-xs text-amber-300">{{ ACTION_LABELS[log.action_type] || log.action_type }} · {{ log.created_at }}</p>
      <p class="mt-1 text-sm text-slate-200">{{ log.operator_name }}（{{ log.from_dept }} → {{ log.to_dept }}）</p>
      <p class="mt-1 text-xs leading-relaxed text-slate-400">{{ log.opinion }}</p>
    </li>
    <li v-if="!logs.length" class="text-xs text-slate-500">暂无流转轨迹</li>
  </ol>
</template>
