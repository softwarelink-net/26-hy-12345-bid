<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { DEMO_USERS } from '@/composables/useApi'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('admin')
const password = ref('Admin@2026')
const loading = ref(false)
const errorMsg = ref('')

function fillDemo(name: string, pwd: string) {
  username.value = name
  password.value = pwd
}

async function submit() {
  errorMsg.value = ''
  loading.value = true
  try {
    await auth.login(username.value, password.value)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.push(redirect)
  } catch (e) {
    errorMsg.value = e instanceof Error ? e.message : '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="panel space-y-5 p-6" @submit.prevent="submit">
    <div>
      <h2 class="text-lg font-semibold text-slate-100">身份认证</h2>
      <p class="mt-1 text-xs text-slate-400">JWT · RBAC 四级权限 · 国密脱敏会话 · CZZB26A016CS</p>
    </div>

    <div class="space-y-3">
      <label class="block text-xs text-slate-400">
        登录账号
        <input v-model="username" type="text" required class="input-dark" autocomplete="username" />
      </label>
      <label class="block text-xs text-slate-400">
        密码
        <input v-model="password" type="password" required class="input-dark" autocomplete="current-password" />
      </label>
    </div>

    <p v-if="errorMsg" class="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
      {{ errorMsg }}
    </p>

    <button type="submit" class="btn-primary w-full" :disabled="loading">
      {{ loading ? '校验中…' : '登录控制台' }}
    </button>

    <div class="grid grid-cols-2 gap-2">
      <button
        v-for="d in DEMO_USERS"
        :key="d.username"
        type="button"
        class="rounded border border-blue-900 px-2 py-1 text-[11px] text-slate-400 hover:border-amber-500/50 hover:text-amber-300"
        @click="fillDemo(d.username, d.password)"
      >
        {{ d.full_name }}
      </button>
    </div>
  </form>
</template>
