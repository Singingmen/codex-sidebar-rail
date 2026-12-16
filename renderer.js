// The Codex++ shell installs its own buttons inside nav[data-app-navigation-rail].
// Keep the real destination and menu controls in React's tree and forward activation.
window.codexPlus.extension((ctx) => {
  const railId = 'cpr-side-rail'
  const rootSelector = '#app-shell-sidebar [data-sidebar-navigation-root][data-sidebar-flat="true"]'
  const primary = '[data-sidebar-primary-navigation] [data-sidebar-nav-list]'
  const profileSelector = ':scope > div button[data-block][aria-haspopup="menu"]'
  const mirrored = new Map()
  let currentRoot = null
  let newChat = null
  let hintOwner = null
  let cancelHint = null

  function element(tag, className) {
    const node = document.createElement(tag)
    node.setAttribute('data-codex-plus-ext', ctx.id)
    if (className) node.className = className
    return node
  }

  const style = element('style')
  style.id = 'codex-plus-ext-' + ctx.id + '-style'
  style.textContent = `
    #cpr-side-rail {
      --cpr-ink: var(--codex-plus-text, var(--color-text, CanvasText));
      --cpr-muted: color-mix(in srgb, var(--cpr-ink) 64%, transparent);
      --cpr-line: color-mix(in srgb, var(--cpr-ink) 11%, transparent);
      display: flex;
      position: relative;
      flex: 0 0 52px;
      width: 52px;
      min-height: 0;
      align-self: stretch;
      flex-direction: column;
      align-items: center;
      box-sizing: border-box;
      pointer-events: auto;
      -webkit-app-region: no-drag;
      color: var(--cpr-ink);
      z-index: 25;
    }
    #cpr-side-rail::after {
      content: "";
      position: absolute;
      inset: 12px 0 10px auto;
      width: 1px;
      pointer-events: none;
      background: var(--cpr-line);
    }
    #cpr-side-rail .cpr-links {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      padding: 12px 0 6px;
      width: 100%;
      flex: 1 1 auto;
      min-height: 0;
      overflow: hidden auto;
      overscroll-behavior: contain;
      scrollbar-width: none;
    }
    #cpr-side-rail :is(.cpr-links button, .cpr-profile) {
      all: unset;
      box-sizing: border-box;
      display: grid;
      position: relative;
      place-items: center;
      flex: none;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      color: var(--cpr-muted);
      cursor: var(--cursor-interaction, pointer);
      transition: background-color 120ms, color 120ms;
      user-select: none;
    }
    #cpr-side-rail :is(.cpr-links button, .cpr-profile):hover,
    #cpr-side-rail :is(.cpr-links button, .cpr-profile)[aria-expanded="true"] {
      background: color-mix(in srgb, var(--cpr-ink) 6%, transparent);
      color: var(--cpr-ink);
    }
    #cpr-side-rail .cpr-links button[aria-current="page"] {
      color: var(--cpr-ink);
      background: color-mix(in srgb, var(--cpr-ink) 9%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cpr-ink) 3%, transparent);
    }
    #cpr-side-rail :is(.cpr-profile, .cpr-links button):focus-visible {
      outline: 2px solid var(--cpr-ink);
      outline-offset: 1px;
    }
    #cpr-side-rail .cpr-links button:disabled { opacity: .4; cursor: default; }
    #cpr-side-rail :is(.cpr-links button, .cpr-profile) svg {
      display: block;
      width: 19px;
      height: 19px;
      pointer-events: none;
    }
    #cpr-side-rail .cpr-links > [data-sidebar-destination] { margin-bottom: 5px; }
    #cpr-side-rail .cpr-links > [data-sidebar-destination][aria-current="page"] svg {
      fill: currentColor;
    }
    #cpr-side-rail .cpr-pins {
      display: flex;
      align-items: center;
      flex-direction: column;
      gap: inherit;
      flex: none;
    }
    #cpr-side-rail .cpr-pins:empty { display: none; }
    #cpr-side-rail .cpr-pins:not(:first-child)::before {
      content: "";
      height: 1px;
      width: 24px;
      background: var(--cpr-line);
      margin: 3px 0;
    }
    #cpr-side-rail .cpr-profile { margin: 4px 0 5px; }
    #cpr-side-rail .cpr-profile[hidden] { display: none; }
    #cpr-side-rail:has(> .codex-quota-ring-widget) .cpr-links { margin-bottom: 45px; }
    #cpr-side-rail .codex-quota-ring-card::before {
      content: "";
      position: absolute;
      bottom: -15px;
      left: -14px;
      width: 20px;
      height: 32px;
    }
    #cpr-side-rail .cpr-hint {
      position: absolute;
      inset-inline-start: 48px;
      transform: translateY(-50%);
      pointer-events: none;
      z-index: 40;
      max-width: 180px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      padding: 5px 10px;
      border-radius: 8px;
      font: 500 12px/18px var(--font-sans, system-ui, sans-serif);
      background: var(--cpr-ink);
      color: var(--codex-plus-bg-elevated, Canvas);
      box-shadow: 0 2px 6px #0001;
    }
    /* Keep the original controls mounted so their menus, actions and state stay native. */
    #app-shell-sidebar [data-cpr-source] {
      position: absolute !important;
      visibility: hidden !important;
      pointer-events: none !important;
      margin: 0 !important;
      inset: 0 auto auto 0 !important;
      min-width: 0 !important;
      width: 1px !important;
      height: 32px !important;
      translate: 0 var(--cpr-anchor-y, 0px);
    }
    #app-shell-sidebar [data-sidebar-navigation-root] > div > div:has([data-cpr-source="profile"]):not(:has(button:not([data-cpr-source]))) {
      position: absolute;
      inset: auto 0 0;
      height: 0;
    }
    @media (prefers-reduced-motion: reduce) {
      #cpr-side-rail :is(.cpr-links button, .cpr-profile) { transition: none; }
    }
`

  const rail = element('nav')
  rail.id = railId
  rail.setAttribute('aria-label', '应用导航') // codex-quota-ring 0.3.6 uses this landmark.
  rail.setAttribute('data-app-navigation-rail', 'true')
  const links = element('div', 'cpr-links')
  const pins = element('div', 'cpr-pins')
  const home = element('button')
  home.type = 'button'
  // A stable anchor for the host. It clones this button, then removes its destination.
  home.setAttribute('data-sidebar-destination', ctx.id + ':home')
  home.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3.5 10.7Q3.5 9.8 4.2 9.2L10.6 3.9Q12 2.8 13.4 3.9L19.8 9.2Q20.5 9.8 20.5 10.7V18.7Q20.5 20.4 18.8 20.4H15V15.6Q15 14 13.4 14H10.6Q9 14 9 15.6V20.4H5.2Q3.5 20.4 3.5 18.7Z"/></svg>'
  const hint = element('div', 'cpr-hint')
  hint.setAttribute('aria-hidden', 'true')
  hint.hidden = true
  links.append(home, pins)
  rail.append(links, hint)

  function hideHint() {
    cancelHint?.()
    cancelHint = null
    hintOwner = null
    hint.hidden = true
  }

  function showHint(button) {
    hideHint()
    hintOwner = button
    cancelHint = ctx.setTimeout(() => {
      cancelHint = null
      if (!button.isConnected || button.getAttribute('aria-expanded') === 'true') return
      const box = rail.getBoundingClientRect()
      const rect = button.getBoundingClientRect()
      if (!box.height || !rect.height) return
      hint.textContent = button.getAttribute('aria-label')
      hint.style.top = ((rect.top + rect.height / 2 - box.top) / box.height * 100) + '%'
      hint.hidden = false
    }, 160)
  }

  function bindButton(button, activate) {
    button.addEventListener('pointerenter', () => showHint(button))
    button.addEventListener('pointerleave', hideHint)
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) showHint(button) })
    button.addEventListener('blur', hideHint)
    button.addEventListener('click', () => {
      hideHint()
      activate()
    })
  }

  function returnFromPage() {
    if (!document.documentElement.hasAttribute('data-codex-plus-page-open')) return false
    const back = document.querySelector('[data-app-shell-sidebar-history] button:first-child')
    if (back && !back.disabled) back.click()
    // Some Codex builds keep the back button outside the header Codex++ watches.
    // Codex++ closes its page on any sidebar button click, so use a throwaway one.
    if (document.documentElement.hasAttribute('data-codex-plus-page-open')) {
      const host = currentRoot || document.querySelector(rootSelector)
      if (host) {
        const proxy = document.createElement('button')
        proxy.type = 'button'
        proxy.hidden = true
        host.append(proxy)
        proxy.click()
        proxy.remove()
      }
    }
    return true
  }

  bindButton(home, () => {
    if (!returnFromPage()) newChat?.click()
  })

  // Radix menus use Enter or pointerdown. A plain .click() can leave them closed.
  function activateSource(source, button) {
    if (!source.isConnected || source.disabled || source.getAttribute('aria-disabled') === 'true') return
    if (source.getAttribute('aria-haspopup') !== 'menu') {
      source.click()
      return
    }
    returnFromPage()
    const bounds = button.getBoundingClientRect()
    source.style.removeProperty('--cpr-anchor-y')
    const anchor = source.getBoundingClientRect()
    if (anchor.height > 0) {
      const offset = (bounds.top - anchor.top) * source.offsetHeight / anchor.height
      source.style.setProperty('--cpr-anchor-y', offset + 'px')
    }
    const enter = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })
    if (source.dispatchEvent(enter) && source.getAttribute('aria-expanded') !== 'true') source.click()
    ctx.setTimeout(() => {
      if (button.isConnected && source.isConnected) setAttribute(button, 'aria-expanded', source.getAttribute('aria-expanded'))
    }, 0)
  }

  function setAttribute(node, key, value) {
    if (node.getAttribute(key) === value) return
    if (value === null) node.removeAttribute(key)
    else node.setAttribute(key, value)
  }

  function removeMirror(source, button) {
    if (hintOwner === button) hideHint()
    source.removeAttribute('data-cpr-source')
    source.style.removeProperty('--cpr-anchor-y')
    button.remove()
    mirrored.delete(source)
  }

  function unmount() {
    hideHint()
    for (const [source, button] of mirrored) removeMirror(source, button)
    rail.remove()
    currentRoot = null
    newChat = null
  }

  function mount() {
    const root = document.querySelector(rootSelector)
    const otherRail = document.querySelector('nav[data-app-navigation-rail]:not(#cpr-side-rail), nav[aria-label="应用导航"]:not(#cpr-side-rail)')
    if (!root || otherRail) {
      if (currentRoot) unmount()
      return
    }
    if (root !== currentRoot) {
      unmount()
      currentRoot = root
    }
    if (rail.parentElement !== root.parentElement) root.before(rail)
    newChat = root.querySelector(primary + ' [data-codex-tab-conversation-drop-target] > button')
    const title = /^zh/i.test(document.documentElement.lang) ? '主页' : 'Home'
    setAttribute(home, 'aria-label', title)
  }

  function syncLinks() {
    if (!currentRoot?.isConnected || !rail.isConnected) return
    const rows = currentRoot.querySelectorAll('[data-app-action-sidebar-scroll] ' + primary + ' > :is(button, a)')
    const profile = currentRoot.querySelector(profileSelector)
    const live = new Set()
    let index = 0
    let selected = false
    for (const source of [...rows, profile]) {
      if (!source || source.hidden || source.closest('[data-codex-plus-ext], [hidden]')) continue
      const menu = source.getAttribute('aria-haspopup') === 'menu'
      if (!menu && !source.hasAttribute('data-sidebar-destination')) continue
      const label = (source === profile ? source.textContent.trim() : '') || source.getAttribute('aria-label') || source.textContent.trim()
      const icon = source.querySelector('svg')
      if (!label || !icon) continue
      live.add(source)
      let button = mirrored.get(source)
      if (!button) {
        button = element('button', source === profile ? 'cpr-profile' : 'cpr-link')
        button.type = 'button'
        bindButton(button, () => activateSource(source, button))
        mirrored.set(source, button)
      }
      if (button.originalIcon !== icon) {
        const copy = icon.cloneNode(true)
        copy.removeAttribute('class')
        copy.removeAttribute('id')
        copy.setAttribute('aria-hidden', 'true')
        button.replaceChildren(copy)
        button.originalIcon = icon
      }
      const active = source.getAttribute('aria-current') === 'page' || source.hasAttribute('data-selected')
      selected ||= active
      setAttribute(button, 'aria-label', label)
      setAttribute(button, 'aria-current', active ? 'page' : null)
      setAttribute(button, 'aria-haspopup', menu ? 'menu' : null)
      setAttribute(button, 'aria-expanded', source.getAttribute('aria-expanded'))
      const disabled = source.disabled || source.getAttribute('aria-disabled') === 'true'
      if (button.disabled !== disabled) button.disabled = disabled
      if (source === profile) {
        if (button.parentElement !== rail) rail.insertBefore(button, hint)
      } else {
        const before = pins.children[index++]
        if (before !== button) pins.insertBefore(button, before || null)
      }
      setAttribute(source, 'data-cpr-source', source === profile ? 'profile' : 'link')
    }
    for (const [source, button] of mirrored) {
      if (!live.has(source)) removeMirror(source, button)
    }
    setAttribute(home, 'aria-current', selected ? null : 'page')
  }

  ctx.effect(() => {
    document.head.append(style)
    mount()
    syncLinks()
    return () => {
      unmount()
      style.remove()
    }
  })
  ctx.onScan(mount, { phase: 'light' })
  ctx.onScan(syncLinks)
  ctx.listen(links, 'scroll', hideHint, { passive: true })
  ctx.listen(window, 'blur', hideHint)
  ctx.listen(document, 'keydown', (event) => { if (event.key === 'Escape') ctx.setTimeout(syncLinks, 50) }, true)
  ctx.listen(document, 'pointerdown', () => ctx.setTimeout(syncLinks, 50), true)
})
