<script setup lang="ts">
import { computed } from 'vue'
import { formatNumber } from '../../lib/format'

/** Input rupiah dengan pemisah ribuan; nilai yang dipancarkan tetap angka. */
const props = defineProps<{ modelValue: number | undefined; id: string; placeholder?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: number | undefined] }>()

const text = computed(() => (props.modelValue === undefined ? '' : formatNumber(props.modelValue)))

/* Buang non-digit, mentok 10 digit, lalu format ulang langsung di input. */
function onInput(event: Event) {
  const element = event.target as HTMLInputElement
  const digits = element.value.replace(/\D/g, '').slice(0, 10)
  const value = digits ? Number(digits) : undefined
  element.value = value === undefined ? '' : formatNumber(value)
  emit('update:modelValue', value)
}
</script>

<template>
  <div class="relative">
    <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">Rp</span>
    <input
      :id="id"
      :value="text"
      :placeholder="placeholder"
      inputmode="numeric"
      autocomplete="off"
      class="field-input !pr-12 !pl-10 tabular-nums"
      @input="onInput"
    />
    <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">/kg</span>
  </div>
</template>
