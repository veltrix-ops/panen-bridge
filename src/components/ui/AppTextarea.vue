<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    id: string
    modelValue: string
    label: string
    rows?: number
    placeholder?: string
    hint?: string
    error?: string
    required?: boolean
    maxlength?: number
    minlength?: number
  }>(),
  {
    rows: 3,
    placeholder: '',
    hint: '',
    error: '',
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
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}
</script>

<template>
  <div>
    <label :for="id" class="field-label">{{ label }}</label>
    <textarea
      :id="id"
      :value="modelValue"
      :rows="rows"
      :placeholder="placeholder"
      :required="required"
      :maxlength="maxlength"
      :minlength="minlength"
      :aria-invalid="Boolean(error)"
      :aria-describedby="describedBy"
      class="field-textarea"
      :class="error ? 'border-danger' : ''"
      @input="onInput"
    />
    <p v-if="error" :id="`${id}-error`" class="mt-1 text-xs font-medium text-danger">
      {{ error }}
    </p>
    <p v-else-if="hint" :id="`${id}-hint`" class="field-hint">{{ hint }}</p>
  </div>
</template>
