import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchConfigs, updateConfig } from '@/composables/useApi'
import type { SystemConfig } from '@/types'

export const useAppStore = defineStore(
  'app',
  () => {
    const sidebarCollapsed = ref(false)
    const configs = ref<SystemConfig[]>([])
    const queueCount = ref(6)
    const alertCount = ref(4)
    const realtimeStatus = ref<'ONLINE' | 'DEGRADED'>('ONLINE')

    function toggleSidebar() {
      sidebarCollapsed.value = !sidebarCollapsed.value
    }

    function flag(key: string, fallback = true) {
      const hit = configs.value.find((c) => c.config_key === key)
      if (!hit) return fallback
      return hit.config_value === 'true'
    }

    async function loadConfigs() {
      try {
        const res = await fetchConfigs()
        configs.value = res.data || []
      } catch {
        configs.value = [
          { config_key: 'FEATURE_AI_ASR_DIALECT', config_value: 'true', category: 'FEATURE_FLAG' },
          { config_key: 'FEATURE_AI_AUTO_DISPATCH', config_value: 'true', category: 'FEATURE_FLAG' },
          { config_key: 'FEATURE_SM4_DATA_MASKING', config_value: 'true', category: 'SECURITY' },
        ]
      }
    }

    async function setFlag(key: string, value: boolean) {
      await updateConfig(key, value ? 'true' : 'false')
      await loadConfigs()
    }

    return {
      sidebarCollapsed,
      configs,
      queueCount,
      alertCount,
      realtimeStatus,
      toggleSidebar,
      flag,
      loadConfigs,
      setFlag,
    }
  },
  { persist: { pick: ['sidebarCollapsed'] } },
)
