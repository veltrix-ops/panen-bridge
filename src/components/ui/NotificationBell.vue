<script setup lang="ts">
/** Lonceng notifikasi di header dengan badge unread dan dropdown. */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Bell } from '@lucide/vue'
import { useNotifications } from '../../lib/notifications'

const { items, unread, isRead, markRead, refresh } = useNotifications()
const route = useRoute()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

/* Klik di luar atau Escape nutup dropdown. */
function onPointer(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

/* Tiap pindah halaman: tutup panel dan refresh notifikasi. */
watch(
  () => route.fullPath,
  () => {
    open.value = false
    void refresh()
  },
)
onMounted(() => {
  void refresh()
  document.addEventListener('pointerdown', onPointer)
  document.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onPointer)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      class="relative rounded-full p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-primary active:bg-border"
      :aria-label="unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'"
      :aria-expanded="open"
      @click="open = !open"
    >
      <Bell class="size-5" aria-hidden="true" />
      <span
        v-if="unread"
        class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white"
        aria-hidden="true"
      >
        {{ unread }}
      </span>
    </button>

    <Transition name="pop">
    <div
      v-if="open"
      class="origin-top-right absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-surface shadow-lift"
    >
      <!-- Header panel plus aksi tandai semua dibaca. -->
      <div class="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <h2 class="font-display text-sm font-bold">Notifikasi</h2>
        <button
          v-if="unread"
          type="button"
          class="text-xs font-semibold text-primary hover:underline"
          @click="markRead(items.map((item) => item.id))"
        >
          Tandai semua dibaca
        </button>
      </div>
      <p v-if="!items.length" class="px-4 py-6 text-center text-sm text-muted">Belum ada notifikasi.</p>
      <!-- Item diklik langsung dianggap dibaca. -->
      <ul v-else class="divide-y divide-border">
        <li v-for="item in items" :key="item.id">
          <RouterLink
            :to="item.to"
            class="flex gap-3 px-4 py-3 hover:bg-surface-muted"
            :class="isRead(item.id) ? '' : 'bg-primary-soft/40'"
            @click="markRead([item.id]); open = false"
          >
            <span
              class="mt-1.5 size-2 shrink-0 rounded-full"
              :class="isRead(item.id) ? 'bg-transparent' : 'bg-primary'"
              aria-hidden="true"
            />
            <span class="min-w-0">
              <span class="block text-sm" :class="isRead(item.id) ? 'text-muted-strong' : 'font-semibold'">
                {{ item.title }}
                <span class="sr-only">{{ isRead(item.id) ? 'sudah dibaca' : 'belum dibaca' }}</span>
              </span>
              <span class="block truncate text-xs text-muted">{{ item.body }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </div>
    </Transition>
  </div>
</template>
