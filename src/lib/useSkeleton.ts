/** Kapan skeleton tampil: ngikutin loading, tapi sekali muncul ditahan sebentar biar nggak kedip. */
import { onScopeDispose, ref, watch, type Ref } from 'vue'

export function useSkeleton(loading: Ref<boolean>, minMs = 350): Ref<boolean> {
  const shown = ref(loading.value)
  let since = Date.now()
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(loading, (busy) => {
    clearTimeout(timer)
    if (busy) {
      if (!shown.value) since = Date.now()
      shown.value = true
      return
    }
    const rest = minMs - (Date.now() - since)
    if (rest > 0) timer = setTimeout(() => (shown.value = false), rest)
    else shown.value = false
  })
  onScopeDispose(() => clearTimeout(timer))
  return shown
}
