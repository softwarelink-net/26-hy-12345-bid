<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, RouterLink, useRoute } from 'vue-router'

const route = useRoute()
const isTender = computed(() => route.name === 'tender')
</script>

<template>
  <div
    class="relative flex min-h-[calc(100vh-40px)] items-center justify-center overflow-hidden bg-gradient-to-br from-gov-900 via-gov-800 to-slate-950 px-4 py-10"
  >
    <div
      class="pointer-events-none absolute inset-0 opacity-30"
      style="background: radial-gradient(circle at 20% 20%, #1e40af, transparent 42%), radial-gradient(circle at 80% 0%, #7f1d1d, transparent 32%)"
    />
    <div class="relative w-full" :class="isTender ? 'max-w-5xl' : 'max-w-md'">
      <div class="mb-8 text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-amber-400/50 bg-gov-800 text-amber-300">
          <span class="text-lg font-bold">热</span>
        </div>
        <h1 class="text-xl font-semibold tracking-wide text-slate-100">河源市政务服务和数据管理局</h1>
        <p class="mt-1 text-sm text-blue-200/80">12345 政务服务便民热线智能化升级 · CZZB26A016CS</p>
        <div class="mt-3 flex justify-center gap-4 text-xs">
          <RouterLink to="/login" class="text-blue-300 hover:text-white">登录控制台</RouterLink>
          <RouterLink to="/tender" class="text-amber-300 hover:text-amber-200">招标公告公示</RouterLink>
        </div>
      </div>
      <RouterView />
    </div>
  </div>
</template>
