<!-- Input pencarian dengan debounce 300ms. -->
<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { Search } from '@lucide/vue'

/** Pencarian langsung: nilai dikirim setelah pengguna berhenti mengetik sebentar. */
const props = defineProps<{ modelValue: string; label: string; placeholder: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const text = ref(props.modelValue)
let timer: number | undefined

/** kirim sekarang, hanya kalau nilainya berubah */
function send() {
  window.clearTimeout(timer)
  const value = text.value.trim()
  if (value !== props.modelValue) emit('update:modelValue', value)
}

/** restart timer tiap ketikan */
function onInput() {
  window.clearTimeout(timer)
  timer = window.setTimeout(send, 300)
}

/* sinkron kalau parent mengubah nilai, mis. reset filter */
watch(
  () => props.modelValue,
  (value) => {
    if (value !== text.value.trim()) text.value = value
  },
)
onUnmounted(() => window.clearTimeout(timer))
</script>

<template>
  <div class="relative">
    <Search
      class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
    <input
      v-model="text"
      type="search"
      autocomplete="off"
      class="field-input !pl-9"
      :aria-label="label"
      :placeholder="placeholder"
      @input="onInput"
      @search="send"
      @keydown.enter.prevent="send"
    />
  </div>
</template>
