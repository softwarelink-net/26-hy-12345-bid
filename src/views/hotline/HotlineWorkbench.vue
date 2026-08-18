<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { createOrder, fetchHotlineSession } from '@/composables/useApi'
import { useAppStore } from '@/stores/app'
import { DISTRICTS } from '@/types'

const app = useAppStore()
const ringing = ref(true)
const talking = ref(false)
const elapsed = ref(0)
const asrText = ref('')
const session = ref<Record<string, unknown> | null>(null)
const nlpHint = ref('')
let clock: number | null = null
let typeTimer: number | null = null

const form = reactive({
  source_channel: 'PHONE',
  caller_name: '李伟强',
  caller_phone: '13827812345',
  caller_id_card: '441602198405123311',
  district_code: '441602',
  district_name: '源城区',
  subject: '源城区新江路某住宅区夜间水压偏低影响用水反映',
  content: '反映源城区新江路高层住宅晚高峰水压不足，疑似二次供水加压泵故障，申请市政供水部门核查。',
  priority: 'URGENT',
  ai_asr_transcript: '',
})

const rag = computed(() => (Array.isArray(session.value?.rag) ? session.value?.rag : []) as Array<Record<string, string | number>>)
const caller = computed(() => (session.value?.caller || {}) as Record<string, string | number>)

function pickup() {
  ringing.value = false
  talking.value = true
  elapsed.value = 0
  asrText.value = ''
  streamAsr()
}

function hangup() {
  talking.value = false
  ringing.value = false
  if (clock) window.clearInterval(clock)
}

function streamAsr() {
  const segs = (session.value?.asr_segments || []) as string[]
  let i = 0
  const dialect = app.flag('FEATURE_AI_ASR_DIALECT')
  typeTimer = window.setInterval(() => {
    if (i >= segs.length) {
      if (typeTimer) window.clearInterval(typeTimer)
      form.ai_asr_transcript = asrText.value
      return
    }
    const prefix = dialect ? '【客家方言 ASR】' : '【普通话 ASR】'
    asrText.value += (asrText.value ? '\n' : `${prefix}\n`) + segs[i]
    i += 1
  }, 1400)
}

async function generateSummary() {
  form.subject = String(session.value?.summary || form.subject).slice(0, 48)
  form.content = String(session.value?.summary || form.content)
  form.ai_asr_transcript = asrText.value
}

async function submitOrder() {
  const res = await createOrder({ ...form })
  nlpHint.value = JSON.stringify(res.data?.nlp || res.data)
}

onMounted(async () => {
  try {
    const res = await fetchHotlineSession()
    session.value = res.data
    const c = res.data.caller as Record<string, string>
    form.caller_name = c.name
    form.caller_phone = String(c.phone)
    form.caller_id_card = String(c.id_card)
  } catch {
    session.value = {
      caller: { name: '李伟强', phone: '138****2345', id_card: '4416**********3311', district: '源城区', history: 2 },
      asr_segments: [
        '喂，你好，我系源城区新江路那边嘅住户。',
        '晚高近八点到十点，楼上水压特别细，冲凉都冲唔顺。',
        '物业话二次供水加压泵可能坏咗，但系一直冇人来睇。',
      ],
      summary: '市民反映源城区新江路高层住宅晚高峰水压不足，建议派发源城区住建局。',
      rag: [
        { title: '城镇二次供水设施管理办法（摘录）', hit: 0.93, snippet: '二次供水设施管理单位应保证正常运行。' },
        { title: '河源市市政供水管网报修权责清单', hit: 0.88, snippet: '源城区加压泵站由属地住建局会同水务集团联合处置。' },
      ],
    }
  }
  clock = window.setInterval(() => {
    if (talking.value) elapsed.value += 1
  }, 1000)
})

onUnmounted(() => {
  if (clock) window.clearInterval(clock)
  if (typeTimer) window.clearInterval(typeTimer)
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold text-slate-100">智能话务工作台与座席助手</h1>
        <p class="mt-1 text-sm text-slate-400">
          来电弹屏 · 客家方言 ASR · RAG 知识推荐 · 国密脱敏 {{ app.flag('FEATURE_SM4_DATA_MASKING') ? '已启用' : '已关闭' }}
        </p>
      </div>
      <span class="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
        座席状态 {{ talking ? '通话中' : ringing ? '振铃' : '空闲' }}
      </span>
    </div>

    <div
      v-if="ringing"
      class="panel flex flex-wrap items-center justify-between gap-4 border-amber-400/40 bg-amber-500/10 p-4"
    >
      <div>
        <p class="text-xs text-amber-300">来电弹屏</p>
        <p class="mt-1 text-lg font-semibold text-slate-100">{{ caller.name || '李伟强' }} · {{ caller.phone }}</p>
        <p class="text-xs text-slate-400">{{ caller.district }} · 历史来电 {{ caller.history || 2 }} 次 · 证件 {{ caller.id_card }}</p>
      </div>
      <div class="flex gap-2">
        <button class="btn-gold" @click="pickup">接听</button>
        <button class="btn-ghost" @click="ringing = false">忽略</button>
      </div>
    </div>

    <section class="grid gap-4 xl:grid-cols-3">
      <article class="panel p-4 xl:col-span-2">
        <div class="flex items-center justify-between">
          <p class="text-sm font-semibold">实时通话波形 / ASR 转写</p>
          <p class="font-mono text-xs text-amber-300">{{ Math.floor(elapsed / 60) }}:{{ String(elapsed % 60).padStart(2, '0') }}</p>
        </div>
        <div class="mt-4 flex h-16 items-end gap-1">
          <span
            v-for="n in 32"
            :key="n"
            class="wave-bar w-1.5 rounded-sm bg-sky-400/80"
            :class="{ 'opacity-30': !talking }"
            :style="{ height: `${20 + ((n * 17) % 48)}px`, animationDelay: `${n * 40}ms` }"
          />
        </div>
        <pre class="mt-4 min-h-[140px] whitespace-pre-wrap rounded-md bg-gov-950/80 p-3 text-xs leading-relaxed text-slate-200">{{
          asrText || '等待接听后开始转写…'
        }}</pre>
        <div class="mt-3 flex gap-2">
          <button class="btn-ghost" :disabled="!talking" @click="hangup">挂机整理</button>
          <button class="btn-primary" @click="generateSummary">智能生成工单摘要</button>
        </div>
      </article>

      <article class="panel p-4">
        <p class="text-sm font-semibold">政务知识库 RAG 推荐</p>
        <div class="mt-3 space-y-3">
          <div v-for="item in rag" :key="String(item.title)" class="rounded-md border border-blue-900/60 bg-gov-950/50 p-3">
            <p class="text-xs font-medium text-amber-300">{{ item.title }} · {{ Math.round(Number(item.hit) * 100) }}%</p>
            <p class="mt-1 text-xs leading-relaxed text-slate-400">{{ item.snippet }}</p>
          </div>
        </div>
      </article>
    </section>

    <section class="panel space-y-3 p-4">
      <p class="text-sm font-semibold">结构化工单预填</p>
      <div class="grid gap-3 md:grid-cols-2">
        <input v-model="form.caller_name" class="input-dark" placeholder="市民姓名" />
        <input v-model="form.caller_phone" class="input-dark" placeholder="联系电话（脱敏）" />
        <select v-model="form.district_code" class="input-dark" @change="form.district_name = DISTRICTS.find((d) => d.code === form.district_code)?.name || ''">
          <option v-for="d in DISTRICTS" :key="d.code" :value="d.code">{{ d.name }}</option>
        </select>
        <select v-model="form.priority" class="input-dark">
          <option value="NORMAL">正常</option>
          <option value="URGENT">紧急</option>
          <option value="CRITICAL">特别重大</option>
        </select>
        <input v-model="form.subject" class="input-dark md:col-span-2" placeholder="工单主题" />
        <textarea v-model="form.content" class="input-dark md:col-span-2" rows="3" placeholder="诉求内容" />
      </div>
      <p v-if="nlpHint" class="text-xs text-amber-300">NLP 派单建议：{{ nlpHint }}</p>
      <button class="btn-gold" @click="submitOrder">生成工单并触发智能派单</button>
    </section>
  </div>
</template>
