/* Scroll build component. Needs gsap + ScrollTrigger loaded first.
   ScrollBuild.create('#target', settings): see house-build.settings.js for every option. */
window.ScrollBuild = { create(target, s) {
  const root = typeof target === 'string' ? document.querySelector(target) : target
  if (!root) return
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent?.append(e); return e }
  const last = s.frames - 1, stages = s.stages

  // ---- markup ----
  const headline = root.querySelector('.sb__headline') // optional: written in the page, shown over the first picture
  root.textContent = ''; root.classList.add('sb')
  for (const [k, v] of Object.entries(s.colors || {})) root.style.setProperty('--sb-' + k, v)
  root.style.setProperty('--sb-count', stages.length)
  const pin = el('div', 'sb__pin', root), view = el('div', 'sb__view', pin)
  const canvas = el('canvas', 'sb__canvas', view); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', s.alt)
  const intro = headline && el('div', 'sb__intro', view); intro?.append(headline)
  const panel = el('div', 'sb__panel', pin), texts = el('div', 'sb__texts', panel), side = el('div', 'sb__side', panel), nav = el('ol', 'sb__nav', side)
  const items = stages.map(st => {
    const text = el('div', 'sb__text', texts); el('h3', 'sb__title', text, st.title); el('p', 'sb__body', text, st.text)
    const button = el('button', 'sb__jump', el('li', '', nav)); button.type = 'button'; button.setAttribute('aria-label', 'Go to ' + st.label)
    const bar = el('span', 'sb__bar', button); el('i', '', bar); button.append(st.label)
    return { text, button, bar }
  })
  if (s.button) { const a = el('a', 'sb__cta', side, s.button.label); a.href = s.button.href }

  // ---- still version ----
  let dead = false, trigger, tl, stops = []
  const goStatic = () => { if (dead) return; dead = true; trigger?.kill(); root.classList.add('is-static'); root.style.height = ''; if (headline) { panel.prepend(headline); intro.remove() } view.style.backgroundImage = `url("${s.finishedImage}")`; window.ScrollTrigger?.refresh() }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return goStatic()
  view.style.backgroundImage = `url("${s.firstImage}")`
  gsap.registerPlugin(ScrollTrigger)

  // ---- images: start, stages, then coarse to fine, so early scrolling always has something to show ----
  const stacked = matchMedia('(max-aspect-ratio: 1/1)').matches && innerWidth <= 600
  const folder = `${s.path}/${stacked ? 'mobile' : 'desktop'}/`, imgs = []
  let plate, dirty = true
  const load = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src })
  const order = [...new Set([0, ...stages.map(x => x.frame), ...[16, 8, 4, 2, 1].flatMap(n => Array.from({ length: Math.ceil(s.frames / n) }, (_, i) => i * n))])]
  // When scrolling stops, the full-quality version of that one picture is loaded and faded in.
  const sharp = { i: -1, img: null, a: 0, kept: new Map() }, sharpOn = !navigator.connection?.saveData
  const wantSharp = async i => {
    if (sharp.i === i) return
    sharp.i = i; sharp.img = null; sharp.a = 0
    let im = sharp.kept.get(i)
    if (!im) try { im = await load(folder + 'sharp/' + String(i).padStart(3, '0') + '.avif'); await im.decode(); sharp.kept.set(i, im); if (sharp.kept.size > 8) sharp.kept.delete(sharp.kept.keys().next().value) } catch { return }
    if (sharp.i === i) sharp.img = im
  }
  const start = async () => {
    try { plate = await load(folder + 'plate.avif') } catch { return goStatic() }
    let n = 0
    const worker = async () => { while (n < order.length && !dead) { const i = order[n++]; try { imgs[i] = await load(folder + String(i).padStart(3, '0') + '.avif'); dirty = true } catch { /* nearest frame is used */ } } }
    for (let w = 0; w < 6; w++) worker()
  }
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start() } }, { rootMargin: '150% 0px' }).observe(root)

  // Ask the browser to unpack the next few pictures early. It manages the memory itself:
  // holding them as ImageBitmaps crashed the tab in Chrome after long jumps, so don't go back to that.
  let ready = new Set()
  const keepNear = f => {
    const c = Math.round(f), near = new Set()
    for (let i = Math.max(0, c - 5); i <= Math.min(last, c + 5); i++) if (imgs[i]) { near.add(i); if (!ready.has(i)) imgs[i].decode().catch(() => {}) }
    ready = near
  }
  const nearest = i => { for (let d = 0; d <= last; d++) for (const j of [i - d, i + d]) if (imgs[j]) return imgs[j] }

  // ---- drawing ----
  const ctx = canvas.getContext('2d', { alpha: true }); let W = 0, H = 0
  const size = () => { const r = view.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, stacked ? 3 : 2); W = canvas.width = Math.round(r.width * d); H = canvas.height = Math.round(r.height * d); dirty = true }
  new ResizeObserver(size).observe(view)
  const focus = s.focus || { x: .62, y: .7 }
  const draw = f => {
    if (!plate || !W) return
    const k = Math.max(W / plate.naturalWidth, H / plate.naturalHeight), w = plate.naturalWidth * k, h = plate.naturalHeight * k, x = (W - w) * focus.x, y = (H - h) * focus.y
    const a = Math.floor(f), t = f - a, A = nearest(a); if (!A) return
    const put = im => { const fh = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, x, y + h - fh, w, fh) } // frames sit on the bottom edge of the plate
    ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(plate, x, y, w, h); put(A)
    if (t > .02 && a < last) { const B = nearest(a + 1); if (B && B !== A) { ctx.globalAlpha = t; put(B) } }
    if (sharp.img && sharp.a > 0) { ctx.globalAlpha = sharp.a; put(sharp.img) }
  }

  // ---- scroll: build, pause at each stage, build ----
  // Phones get their own length and pauses: one swipe covers far more of the build than a mouse wheel does.
  const pos = { f: 0 }, phone = matchMedia('(max-aspect-ratio: 1/1) and (max-width: 600px)')
  const setup = () => {
    if (dead) return
    const o = { scrollScreens: s.scrollScreens, pause: .24, ...(phone.matches && s.phone) }
    trigger?.kill(); tl?.kill(); pos.f = 0; stops = []
    root.style.height = `calc(${o.scrollScreens * 100}vh + 100svh)`
    tl = gsap.timeline({ defaults: { ease: 'none' } })
    stages.forEach((st, i) => {
      if (i) tl.to(pos, { f: st.frame, duration: st.length || 1 })
      stops.push(tl.duration() + o.pause / 2); tl.to({}, { duration: i === stages.length - 1 ? Math.max(.35, o.pause) : o.pause })
    })
    trigger = ScrollTrigger.create({ animation: tl, trigger: root, start: 'top top', end: 'bottom bottom', scrub: .5 })
  }
  setup(); phone.addEventListener('change', setup)
  items.forEach((it, i) => it.button.addEventListener('click', () => scrollTo({ top: trigger.start + (trigger.end - trigger.start) * stops[i] / tl.duration(), behavior: 'smooth' })))

  let shown = 0, prev = -1, moved = 0, active = -1
  const panelState = f => {
    if (intro) { const o = Math.max(0, Math.min(1, 1 - f / 4)); intro.style.opacity = o; intro.style.visibility = o ? '' : 'hidden' }
    let a = f < 2 ? 0 : stages.findIndex(x => f <= x.frame + 1.5); if (a < 0) a = stages.length - 1
    stages.forEach((st, i) => { const from = i ? stages[i - 1].frame : -1; items[i].bar.style.setProperty('--p', Math.max(0, Math.min(1, (f - from) / (st.frame - from))).toFixed(3)) })
    if (a !== active) { active = a; items.forEach((it, i) => { it.text.classList.toggle('is-on', i === a); i === a ? it.button.setAttribute('aria-current', 'step') : it.button.removeAttribute('aria-current') }) }
  }
  panelState(0)
  gsap.ticker.add((_, ms) => {
    if (dead) return
    if (pos.f !== prev) { if (prev > -1) root.classList.add('is-live'); prev = shown = pos.f; moved = performance.now(); dirty = true } else if (performance.now() - moved > 140) { // at rest: settle on one clean frame
      const goal = Math.round(pos.f), step = goal - shown; if (Math.abs(step) > .001) { shown = Math.abs(step) < .05 ? goal : shown + step * .25; dirty = true }
    }
    const resting = performance.now() - moved > 220 && Number.isInteger(shown)
    if (resting && plate && sharpOn) wantSharp(shown)
    const a = sharp.img && resting && sharp.i === shown ? Math.min(1, sharp.a + ms / 260) : Math.abs(shown - sharp.i) > 2 ? 0 : Math.max(0, sharp.a - ms / 140)
    if (a !== sharp.a) { sharp.a = a; dirty = true }
    if (!resting && !a) sharp.i = -1
    if (dirty) { dirty = false; keepNear(shown); draw(shown); panelState(shown) }
  })
  root.scrollBuild = { state: () => ({ frame: shown, active, loaded: imgs.filter(Boolean).length, sharp: sharp.a === 1 ? sharp.i : null, folder }), get stops() { return stops.map(x => x / tl.duration()) }, get trigger() { return trigger } }
  return root.scrollBuild
} }
