<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/vue'
import OrderList from '@/components/common/OrderList.vue'
import WorkflowTimeline from '@/components/common/WorkflowTimeline.vue'
import { fetchOrder, fetchOrders, handleOrder } from '@/composables/useApi'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { CATEGORIES, DISTRICTS, type WorkOrder, type WorkflowLog } from '@/types'

const app = useAppStore()
const auth = useAuthStore()
const items = ref<WorkOrder[]>([])
const total = ref(0)
const view = ref<'card' | 'table'>('card')
const q = ref('')
const district = ref('')
const status = ref('')
const category = ref('')
const loading = ref(false)
const open = ref(false)
const current = ref<WorkOrder | null>(null)
const logs = ref<WorkflowLog[]>([])
const opinion = ref('')

async function load() {
  loading.value = true
  try {
    const res = await fetchOrders({
      q: q.value,
      district: district.value,
      status: status.value,
      category: category.value,
      pageSize: 24,
    })
    items.value = res.data
    total.value = res.total
  } finally {
    loading.value = false
  }
}

async function openItem(item: WorkOrder) {
  const res = await fetchOrder(item.id)
  current.value = res.data
  logs.value = res.logs || []
  opinion.value = ''
  open.value = true
}

async function submitHandle(action: 'ACCEPT' | 'COMPLETE' | 'REJECT') {
  if (!current.value) return
  await handleOrder(current.value.id, opinion.value || '已按权责办理', action)
  await openItem(current.value)
  await load()
}

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold text-slate-100">工单全生命周期穿透式督办</h1>
        <p class="mt-1 text-sm text-slate-400">
          卡片/列表双视图 · 国密脱敏 {{ app.flag('FEATURE_SM4_DATA_MASKING') ? '已启用' : '已关闭' }} · 受理-派发-处置-答复-回访
        </p>
      </div>
      <button class="btn-ghost" @click="view = view === 'card' ? 'table' : 'card'">
        {{ view === 'card' ? '表格视图' : '卡片视图' }}
      </button>
    </div>

    <div class="panel grid gap-3 p-4 md:grid-cols-4">
      <input v-model="q" class="input-dark md:col-span-2" placeholder="工单号 / 市民 / 主题检索" @keyup.enter="load" />
      <select v-model="district" class="input-dark">
        <option value="">全部区县</option>
        <option v-for="d in DISTRICTS" :key="d.code" :value="d.code">{{ d.name }}</option>
      </select>
      <select v-model="status" class="input-dark">
        <option value="">全部状态</option>
        <option value="PENDING_DISPATCH">待派单</option>
        <option value="PROCESSING">处置中</option>
        <option value="UNDER_REVIEW">审核中</option>
        <option value="RESOLVED">已办结</option>
        <option value="CLOSED">已归档</option>
      </select>
      <select v-model="category" class="input-dark md:col-span-2">
        <option value="">全部分类</option>
        <option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
      </select>
      <button class="btn-primary md:col-span-2" :disabled="loading" @click="load">查询（共 {{ total }} 件）</button>
    </div>

    <OrderList :items="items" :view="view" @open="openItem" />

    <Dialog :open="open" class="relative z-[10000]" @close="open = false">
      <div class="fixed inset-0 bg-black/60" />
      <div class="fixed inset-0 overflow-y-auto p-4">
        <DialogPanel class="panel mx-auto mt-16 max-w-3xl p-6">
          <DialogTitle class="text-lg font-semibold text-slate-100">{{ current?.subject }}</DialogTitle>
          <p class="mt-1 font-mono text-xs text-blue-300">{{ current?.order_no }}</p>
          <div class="mt-4 grid gap-3 text-sm text-slate-300 md:grid-cols-2">
            <p>市民：{{ current?.caller_name }}</p>
            <p>证件号：{{ current?.caller_id_card }}</p>
            <p>联系电话：{{ current?.caller_phone }}</p>
            <p>所属区县：{{ current?.district_name }}</p>
            <p>承办单位：{{ current?.assigned_dept || '待派单' }}</p>
            <p>SLA：{{ current?.sla_deadline }}</p>
          </div>
          <p class="mt-4 text-sm leading-relaxed text-slate-300">{{ current?.content }}</p>
          <p v-if="current?.ai_asr_transcript" class="mt-3 rounded bg-gov-950/70 p-3 text-xs text-slate-400">
            {{ current.ai_asr_transcript }}
          </p>
          <div class="mt-6">
            <p class="mb-3 text-sm font-medium text-amber-300">流转时间轴</p>
            <WorkflowTimeline :logs="logs" />
          </div>
          <div v-if="auth.hasRole(['ROLE_DEPT_HANDLER'])" class="mt-5 space-y-2">
            <textarea v-model="opinion" class="input-dark" rows="3" placeholder="现场核查 / 拟办答复 / 申请延期或协办" />
            <div class="flex flex-wrap gap-2">
              <button class="btn-ghost" @click="submitHandle('ACCEPT')">认领承办</button>
              <button class="btn-gold" @click="submitHandle('COMPLETE')">办结答复</button>
              <button class="btn-ghost" @click="submitHandle('REJECT')">申请退单</button>
            </div>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  </div>
</template>
