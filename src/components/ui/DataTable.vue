<script setup lang="ts">
defineProps<{ caption: string }>()
</script>

<template>
  <div class="w-full overflow-x-auto">
    <table class="w-full min-w-[34rem] border-collapse text-left text-sm">
      <caption class="sr-only">
        {{ caption }}
      </caption>
      <slot />
    </table>
  </div>
</template>
