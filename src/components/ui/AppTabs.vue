<script setup lang="ts">
/** Tab accessible (ARIA tablist) dengan badge count. */
import { nextTick, ref } from 'vue'

export interface AppTabItem {
  id: string
  label: string
  count?: number
  tone?: 'neutral' | 'warning' | 'danger'
}

const props = withDefaults(
  defineProps<{
    tabs: AppTabItem[]
    modelValue: string
    label: string
    idBase?: string
  }>(),
  { idBase: 'tabs' },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const list = ref<HTMLElement | null>(null)

function select(id: string) {
  emit('update:modelValue', id)
}

// navigasi panah/Home/End, fokus ikut pindah.
async function onKeydown(event: KeyboardEvent, index: number) {
  const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  let next = index
  if (event.key === 'ArrowRight') next = (index + 1) % props.tabs.length
  if (event.key === 'ArrowLeft') next = (index - 1 + props.tabs.length) % props.tabs.length
  if (event.key === 'Home') next = 0
  if (event.key === 'End') next = props.tabs.length - 1
  const tab = props.tabs[next]
  if (!tab) return
  select(tab.id)
  await nextTick()
  list.value?.querySelector<HTMLButtonElement>(`#${props.idBase}-tab-${tab.id}`)?.focus()
}
</script>

<template>
  <div
    ref="list"
    role="tablist"
    :aria-label="label"
    class="flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] shadow-[inset_0_-1px_0_var(--color-border)]"
  >
    <button
      v-for="(tab, index) in tabs"
      :id="`${idBase}-tab-${tab.id}`"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.id"
      :aria-controls="`${idBase}-panel-${tab.id}`"
      :tabindex="modelValue === tab.id ? 0 : -1"
      class="inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors"
      :class="
        modelValue === tab.id
          ? 'border-primary text-primary'
          : 'border-transparent text-muted-strong hover:border-border-strong hover:text-text'
      "
      @click="select(tab.id)"
      @keydown="onKeydown($event, index)"
    >
      {{ tab.label }}
      <!-- badge jumlah, warnanya ikut tone. -->
      <span
        v-if="tab.count !== undefined"
        class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
        :class="
          tab.tone === 'danger'
            ? 'bg-danger-soft text-danger'
            : tab.tone === 'warning'
              ? 'bg-harvest-soft text-harvest'
              : modelValue === tab.id
                ? 'bg-primary-soft text-primary'
                : 'bg-surface-muted text-muted-strong'
        "
      >
        {{ tab.count }}
      </span>
    </button>
  </div>
</template>
