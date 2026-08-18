<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchAudit, fetchConfigs, updateConfig } from '@/composables/useApi'
import type { SystemConfig } from '@/types'
import { useAppStore } from '@/stores/app'

const app = useAppStore()
const configs = ref<SystemConfig[]>([])
const audits = ref<Array<Record<string, unknown>>>([])

async function load() {
  const [c, a] = await Promise.all([fetchConfigs(), fetchAudit().catch(() => ({ data: [] }))])
  configs.value = c.data
  audits.value = a.data || []
}

async function save(item: SystemConfig, value: string) {
  await updateConfig(item.config_key, value)
  await app.loadConfigs()
  await load()
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl font-semibold text-slate-100">系统总控与信创合规审计</h1>
      <p class="mt-1 text-sm text-slate-400">国密脱敏规则 · Feature Flags · 不可篡改操作日志</p>
    </div>

    <section class="panel overflow-hidden">
      <p class="panel-header">Feature Flags / 系统参数</p>
      <div class="divide-y divide-blue-900/50">
        <div v-for="c in configs" :key="c.config_key" class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p class="font-mono text-xs text-amber-300">{{ c.config_key }}</p>
            <p class="text-xs text-slate-400">{{ c.description }}</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="rounded bg-gov-800 px-2 py-0.5 text-[10px] text-slate-300">{{ c.category }}</span>
            <button
              v-if="c.category === 'FEATURE_FLAG' || c.category === 'SECURITY'"
              class="btn-ghost !py-1 text-xs"
              @click="save(c, c.config_value === 'true' ? 'false' : 'true')"
            >
              {{ c.config_value === 'true' ? '关闭' : '开启' }}
            </button>
            <input
              v-else
              class="input-dark !mt-0 w-24"
              :value="c.config_value"
              @change="save(c, ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="panel overflow-x-auto">
      <p class="panel-header">操作审计日志（不可篡改存证）</p>
      <table class="min-w-full text-left text-xs">
        <thead class="text-slate-500">
          <tr>
            <th class="px-3 py-2">时间</th>
            <th class="px-3 py-2">用户</th>
            <th class="px-3 py-2">动作</th>
            <th class="px-3 py-2">URI</th>
            <th class="px-3 py-2">方法</th>
            <th class="px-3 py-2">状态</th>
            <th class="px-3 py-2">IP</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in audits" :key="String(row.id)" class="border-t border-blue-900/40 text-slate-300">
            <td class="px-3 py-2 font-mono">{{ row.created_at }}</td>
            <td class="px-3 py-2">{{ row.username }}</td>
            <td class="px-3 py-2">{{ row.action_name }}</td>
            <td class="px-3 py-2">{{ row.request_uri }}</td>
            <td class="px-3 py-2">{{ row.request_method }}</td>
            <td class="px-3 py-2">{{ row.status_code }}</td>
            <td class="px-3 py-2">{{ row.ip_address }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>
