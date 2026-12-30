<script setup lang="ts">
/** Input form dengan label, hint/error yang nyambung ke ARIA, dan toggle lihat password. */
import { computed, ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'

const props = withDefaults(
  defineProps<{
    id: string
    modelValue: string
    label?: string
    type?: 'text' | 'email' | 'password' | 'tel'
    placeholder?: string
    autocomplete?: string
    error?: string
    hint?: string
    required?: boolean
  }>(),
  {
    label: '',
    type: 'text',
    placeholder: '',
    autocomplete: 'off',
    error: '',
    hint: '',
    required: false,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

// error menang atas hint buat aria-describedby
const describedBy = computed(() => {
  if (props.error) return `${props.id}-error`
  if (props.hint) return `${props.id}-hint`
  return undefined
})

// khusus type password
const revealed = ref(false)

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div>
    <label v-if="label" :for="id" class="mb-1.5 block text-sm font-medium text-text">
      {{ label }}
    </label>
    <div class="relative">
    <input
      :id="id"
      :value="modelValue"
      :type="type === 'password' && revealed ? 'text' : type"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :required="required"
      :aria-invalid="Boolean(error)"
      :aria-describedby="describedBy"
      class="h-11 w-full rounded-md border bg-surface px-3 text-sm text-text placeholder:text-muted"
      :class="[error ? 'border-danger' : 'border-border', type === 'password' ? 'pr-12' : '']"
      @input="onInput"
    />
    <!-- tombol mata, muncul hanya di field password -->
    <button
      v-if="type === 'password'"
      type="button"
      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-muted hover:text-text"
      :aria-label="revealed ? 'Sembunyikan password' : 'Tampilkan password'"
      :aria-pressed="revealed"
      @click="revealed = !revealed"
    >
      <EyeOff v-if="revealed" class="size-4" aria-hidden="true" />
      <Eye v-else class="size-4" aria-hidden="true" />
    </button>
    </div>
    <p v-if="error" :id="`${id}-error`" class="mt-1 text-xs font-medium text-danger">
      {{ error }}
    </p>
    <p v-else-if="hint" :id="`${id}-hint`" class="mt-1 text-xs text-muted-strong">{{ hint }}</p>
  </div>
</template>
