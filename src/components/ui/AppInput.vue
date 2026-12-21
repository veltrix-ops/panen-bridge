<script setup lang="ts">
import { computed } from 'vue'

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

const describedBy = computed(() => {
  if (props.error) return `${props.id}-error`
  if (props.hint) return `${props.id}-hint`
  return undefined
})

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div>
    <label v-if="label" :for="id" class="mb-1.5 block text-sm font-medium text-text">
      {{ label }}
    </label>
    <input
      :id="id"
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :required="required"
      :aria-invalid="Boolean(error)"
      :aria-describedby="describedBy"
      class="h-11 w-full rounded-md border bg-surface px-3 text-sm text-text placeholder:text-muted"
      :class="error ? 'border-danger' : 'border-border'"
      @input="onInput"
    />
    <p v-if="error" :id="`${id}-error`" class="mt-1 text-xs font-medium text-danger">
      {{ error }}
    </p>
    <p v-else-if="hint" :id="`${id}-hint`" class="mt-1 text-xs text-muted-strong">{{ hint }}</p>
  </div>
</template>
