<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/vue'
import WorkflowTimeline from '@/components/common/WorkflowTimeline.vue'
import { dispatchOrder, fetchOrder, fetchOrders } from '@/composables/useApi'
import { STATUS_LABELS, type WorkOrder, type WorkflowLog } from '@/types'

const items = ref<WorkOrder[]>([])
const current = ref<WorkOrder | null>(null)
const logs = ref<WorkflowLog[]>([])
const open = ref(false)
const toDept = ref('')
const opinion = ref('')
const action = ref('DISPATCH')

async function load() {
  const res = await fetchOrders({ pageSize: 50 })
  items.value = res.data
}

async function openItem(item: WorkOrder) {
  const res = await fetchOrder(item.id)
  current.value = res.data
  logs.value = res.logs || []
  toDept.value = res.data.assigned_dept || String(res.data.ai_nlp_suggestion || '')
  opinion.value = ''
  open.value = true
}

async function submit() {
  if (!current.value) return
  await dispatchOrder(current.value.id, toDept.value, opinion.value, action.value)
  open.value = false
  await load()
}

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-xl font-semibold text-slate-100">多级智能分派与争议协同中心</h1>
      <p class="mt-1 text-sm text-slate-400">NLP 意图识别 · 权责匹配 · 退单仲裁 · 跨部门联合会商</p>
    </div>
    <div class="panel overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead class="text-xs text-slate-400">
          <tr>
            <th class="px-3 py-2">工单号</th>
            <th class="px-3 py-2">主题</th>
            <th class="px-3 py-2">分类 / NLP</th>
            <th class="px-3 py-2">状态</th>
            <th class="px-3 py-2">建议承办</th>
            <th class="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id" class="border-t border-blue-900/50">
            <td class="px-3 py-2 font-mono text-xs text-blue-300">{{ item.order_no }}</td>
            <td class="max-w-sm truncate px-3 py-2">{{ item.subject }}</td>
            <td class="px-3 py-2 text-xs">{{ item.category_l1 }} · {{ item.ai_nlp_suggestion }}</td>
            <td class="px-3 py-2"><span class="badge-yellow">{{ STATUS_LABELS[item.status] }}</span></td>
            <td class="px-3 py-2 text-xs">{{ item.assigned_dept || '待推荐' }}</td>
            <td class="px-3 py-2"><button class="btn-primary !py-1 text-xs" @click="openItem(item)">派单 / 会商</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <Dialog :open="open" class="relative z-[10000]" @close="open = false">
      <div class="fixed inset-0 bg-black/60" />
      <div class="fixed inset-0 overflow-y-auto p-4">
        <DialogPanel class="panel mx-auto mt-16 max-w-2xl space-y-4 p-6">
          <DialogTitle class="text-lg font-semibold">下达派单 / 仲裁指令</DialogTitle>
          <p class="text-sm text-slate-300">{{ current?.subject }}</p>
          <p class="text-xs text-amber-300">NLP 建议：{{ current?.ai_nlp_suggestion }}</p>
          <select v-model="action" class="input-dark">
            <option value="DISPATCH">确认派单</option>
            <option value="TRANSFER">转派交办</option>
            <option value="CONSULT">跨部门会商</option>
            <option value="REJECT">退单仲裁</option>
          </select>
          <input v-model="toDept" class="input-dark" placeholder="承办单位" />
          <textarea v-model="opinion" class="input-dark" rows="3" placeholder="会商意见 / 转办要求 / 退单理由" />
          <button class="btn-gold w-full" @click="submit">提交指令</button>
          <WorkflowTimeline :logs="logs" />
        </DialogPanel>
      </div>
    </Dialog>
  </div>
</template>
