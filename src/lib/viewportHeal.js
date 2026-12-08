/**
 * Keeps the app full-height on an iPhone home screen.
 *
 * WebKit has a bug in home-screen web apps: once the keyboard has been up, the
 * viewport comes back about 59px short and stays short until the app is
 * force-quit. The shell is fixed to the viewport, so it follows it up and a
 * blank strip opens under the tab bar, with the page cut off along its top.
 *
 * Taking the full-height element out of layout and putting it straight back
 * makes WebKit measure the viewport again ("Fixing the iOS standalone PWA
 * keyboard bug that shrinks your viewport", dev.to). It happens inside one
 * frame, so nothing flashes. display: none drops scroll positions, so every
 * scrolled element inside the shell is put back where it was.
 *
 * Only runs in an installed app. In a browser tab Safari's own toolbars are in
 * charge of the bottom edge and this has nothing to fix.
 */

const isStandalone = () =>
  window.navigator.standalone === true ||
  window.matchMedia?.('(display-mode: standalone)').matches === true

const isEditing = () => {
  const el = document.activeElement
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable
}

/* iOS reports the screen in portrait whichever way the phone is held. */
const screenHeight = () => {
  const { width, height } = window.screen
  return window.matchMedia('(orientation: portrait)').matches ? Math.max(width, height) : Math.min(width, height)
}

const isShort = () => screenHeight() - window.innerHeight > 1

export function remeasure() {
  const shell = document.querySelector('.shell')
  if (!shell) return
  const kept = []
  for (const el of shell.querySelectorAll('*')) if (el.scrollTop > 0) kept.push([el, el.scrollTop])
  shell.style.display = 'none'
  void shell.offsetHeight
  shell.style.display = ''
  for (const [el, top] of kept) el.scrollTop = top
}

export function installViewportHeal() {
  if (!isStandalone()) return
  let timer
  // The keyboard takes about a tenth of a second to leave. Measuring before it
  // has gone would read the short height again.
  const later = (onlyIfShort) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (isEditing()) return // focus moved to another field; the keyboard is still up
      if (onlyIfShort && !isShort()) return
      remeasure()
    }, 140)
  }
  document.addEventListener('focusout', () => later(false))
  window.visualViewport?.addEventListener('resize', () => later(true))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') later(true)
  })
}
