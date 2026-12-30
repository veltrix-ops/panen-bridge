/** Test durasi minimum skeleton, pakai fake timer. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useSkeleton } from './useSkeleton'

afterEach(() => vi.useRealTimers())

describe('useSkeleton', () => {
  it('holds the skeleton for the minimum duration', async () => {
    vi.useFakeTimers()
    const loading = ref(true)
    const scope = effectScope()
    const shown = scope.run(() => useSkeleton(loading, 350))!

    vi.advanceTimersByTime(100)
    loading.value = false
    await nextTick()
    expect(shown.value).toBe(true)

    vi.advanceTimersByTime(250)
    expect(shown.value).toBe(false)
    scope.stop()
  })

  it('stays hidden when nothing is loading', () => {
    expect(effectScope().run(() => useSkeleton(ref(false)))!.value).toBe(false)
  })
})
