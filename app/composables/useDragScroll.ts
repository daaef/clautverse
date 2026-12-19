/**
 * Click-and-drag scrolling for a horizontal row (a mouse cannot swipe like a finger can). Touch and trackpads already
 * scroll natively and are left alone: this only reacts to a mouse. A press that moved more than a few pixels is a drag,
 * and the click that follows it is swallowed so a card is not opened by accident. Scroll-snap is switched off while
 * dragging and the row settles on the nearest page afterwards (`snap: 'page'`, for one-slide-at-a-time carousels).
 */
export function useDragScroll(target: Ref<HTMLElement | null | undefined>, options: { snap?: 'page' | 'none' } = {}) {
  const THRESHOLD = 6
  let startX = 0
  let startScroll = 0
  let pressed = false
  let dragging = false

  function onDown(e: PointerEvent) {
    const el = target.value
    if (!el || e.pointerType !== 'mouse' || e.button !== 0) return
    if (el.scrollWidth <= el.clientWidth) return
    pressed = true
    dragging = false
    startX = e.clientX
    startScroll = el.scrollLeft
  }
  function onMove(e: PointerEvent) {
    const el = target.value
    if (!el || !pressed) return
    const dx = e.clientX - startX
    if (!dragging && Math.abs(dx) < THRESHOLD) return
    if (!dragging) {
      dragging = true
      el.setPointerCapture(e.pointerId)
      el.style.scrollSnapType = 'none'
      el.style.cursor = 'grabbing'
      el.style.userSelect = 'none'
    }
    el.scrollLeft = startScroll - dx
  }
  function onUp() {
    const el = target.value
    if (!el || !pressed) return
    pressed = false
    if (!dragging) return
    dragging = false
    el.style.cursor = ''
    el.style.userSelect = ''
    if (options.snap === 'page') {
      const left = Math.round(el.scrollLeft / el.clientWidth) * el.clientWidth
      el.scrollTo({ left, behavior: 'smooth' })
      // Give the smooth scroll time to arrive before snapping is handed back to the browser.
      setTimeout(() => { el.style.scrollSnapType = '' }, 350)
    }
    else {
      el.style.scrollSnapType = ''
    }
    // The click that ends a drag must not open the card under the pointer.
    const swallow = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }
    el.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 0)
  }
  function onDragStart(e: Event) { e.preventDefault() } // pictures inside must not start a native drag-and-drop

  function attach(el: HTMLElement) {
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('dragstart', onDragStart)
    // A mouse gets the "grab" hand; touch screens do not need it.
    if (window.matchMedia('(hover: hover)').matches) el.style.cursor = 'grab'
  }
  function detach(el: HTMLElement) {
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointercancel', onUp)
    el.removeEventListener('dragstart', onDragStart)
  }
  // The row may appear after the page (when its data arrives), so follow the element rather than the mount.
  if (import.meta.client) {
    watch(target, (el, previous) => {
      if (previous) detach(previous)
      if (el) attach(el)
    }, { immediate: true, flush: 'post' })
    onBeforeUnmount(() => { if (target.value) detach(target.value) })
  }
}
