import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
/* mobile: showing/hiding the URL bar fires resize mid-gesture; without this,
   ScrollTrigger re-measures and the scrubbed hero visibly hitches */
ScrollTrigger.config({ ignoreMobileResize: true });

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

let lenis: Lenis | null = null;
let ctx: gsap.Context | null = null;
let io: IntersectionObserver | null = null;
let clockTimer: number | undefined;

/* ------------------------------------------------------------------
   SMOOTH SCROLL
------------------------------------------------------------------ */
function initScroll() {
  if (reduce) return;
  if (lenis) { lenis.destroy(); lenis = null; }
  lenis = new Lenis({
    duration: 1.15,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.6,
  });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  (window as any).__lenis = lenis;
}

/* ------------------------------------------------------------------
   PRELOADER
------------------------------------------------------------------ */
function preloader() {
  const pre = $('.pre');
  if (!pre) return;
  const already = document.documentElement.classList.contains('pre-done');
  const count = $('.pre__count', pre);
  const bar = $('.pre__bar', pre);

  const finish = () => {
    pre.classList.add('is-out');
    document.documentElement.classList.add('pre-done');
    sessionStorage.setItem('na-pre', '1');
    window.setTimeout(() => { pre.style.display = 'none'; }, 1300);
  };

  if (already) { pre.style.display = 'none'; return; }

  const state = { n: 0 };
  gsap.timeline()
    .to(state, {
      n: 100, duration: reduce ? 0.2 : 1.35, ease: 'power2.inOut',
      onUpdate() {
        if (count) count.textContent = String(Math.round(state.n)).padStart(3, '0');
        if (bar) bar.style.width = state.n + '%';
      },
    })
    .add(finish, reduce ? 0 : 0.25);
}

/* ------------------------------------------------------------------
   HEADER
------------------------------------------------------------------ */
function header() {
  const hdr = $('.hdr');
  if (!hdr) return;
  let last = window.scrollY;
  let solid = false;

  const onScroll = () => {
    const y = window.scrollY;
    const nextSolid = y > 80;
    if (nextSolid !== solid) {
      solid = nextSolid;
      hdr.classList.toggle('is-solid', solid);
    }
    if (Math.abs(y - last) > 6) {
      const hide = y > last && y > 180 && !document.body.classList.contains('is-locked');
      hdr.classList.toggle('is-hidden', hide);
      last = y;
    }
  };
  if (lenis) lenis.on('scroll', onScroll);
  else window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile menu */
  const burger = $('.burger');
  const menu = $('.menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      document.body.classList.toggle('is-locked', open);
      burger.setAttribute('aria-expanded', String(open));
      if (lenis) open ? lenis.stop() : lenis.start();
    });
    $$('a', menu).forEach((a) =>
      a.addEventListener('click', () => {
        menu.classList.remove('is-open');
        document.body.classList.remove('is-locked');
        burger.setAttribute('aria-expanded', 'false');
        if (lenis) lenis.start();
      })
    );
  }
}

/* ------------------------------------------------------------------
   IN-PAGE NAVIGATION — smooth scroll for same-page anchors
   (nav links are written as /#obra so they also work from /manual)
------------------------------------------------------------------ */
function hashNav() {
  const scrollToId = (id: string, smooth = true) => {
    const target = document.getElementById(id);
    if (!target) return false;
    const offset = -1 * (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 64) - 8;
    if (lenis) {
      lenis.scrollTo(target, { offset, duration: 1.25 });
    } else {
      const top = target.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    }
    return true;
  };

  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement)?.closest?.('a') as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!href.includes('#')) return;

    const [path, hash] = href.split('#');
    if (!hash) return;
    const samePage = path === '' || path === '/' || path === location.pathname;
    if (!samePage) return;

    if (scrollToId(hash)) {
      e.preventDefault();
      history.replaceState(null, '', `#${hash}`);
      const menu = $('.menu');
      if (menu?.classList.contains('is-open')) {
        menu.classList.remove('is-open');
        document.body.classList.remove('is-locked');
        $('.burger')?.setAttribute('aria-expanded', 'false');
        lenis?.start();
      }
    }
  });

  /* arriving with a hash already in the URL */
  if (location.hash.length > 1) {
    const id = location.hash.slice(1);
    window.setTimeout(() => scrollToId(id, false), 120);
  }
}

/* ------------------------------------------------------------------
   CLOCK — Panamá
------------------------------------------------------------------ */
function clocks() {
  const els = $$('[data-clock]');
  if (!els.length) return;
  const tick = () => {
    els.forEach((el) => {
      const tz = el.getAttribute('data-clock') || 'America/Panama';
      el.textContent = new Intl.DateTimeFormat('es-PA', {
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz,
      }).format(new Date());
    });
  };
  tick();
  window.clearInterval(clockTimer);
  clockTimer = window.setInterval(tick, 20000);
}

/* ------------------------------------------------------------------
   REVEALS
------------------------------------------------------------------ */
const REVEAL = '[data-rise],[data-fade],[data-line],[data-mask],[data-img-reveal],[data-wipe],.lines,[data-count],[data-scramble],.sec-head>.label';

function reveals() {
  if (io) io.disconnect();
  if (reduce) {
    $$(REVEAL)
      .forEach((el) => {
        el.classList.add('is-in');
        if (el.hasAttribute('data-count')) el.textContent = el.getAttribute('data-count');
      });
    return;
  }

  io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        el.classList.add('is-in');
        /* a fully clipped photo has no visible area to intersect: its crop parent is observed instead */
        el.querySelectorAll(':scope > .rv-pic').forEach((p) => p.classList.add('is-in'));

        if (el.hasAttribute('data-group')) {
          const kids = Array.from(el.children).filter(
            (c) => !c.classList.contains('sr-only')
          ) as HTMLElement[];
          kids.forEach((k, i) => { k.style.transitionDelay = `${0.04 + i * 0.075}s`; });
        }
        if (el.hasAttribute('data-count')) countUp(el);
        if (el.hasAttribute('data-scramble') || el.matches('.sec-head>.label')) scramble(el);
        io?.unobserve(el);
      });
    },
    /* expand upward hard: anything already scrolled past (deep link, anchor jump,
       restored scroll position, fast flick) must still resolve to visible */
    { rootMargin: '150% 0px -10% 0px', threshold: 0 }
  );

  /* every content photograph enters the same way: uncovered from below while
     it settles out of an over-scale. Only where the parent already crops, so
     the scale never spills; pieces with their own choreography are skipped. */
  $$('main picture').forEach((p) => {
    if (p.closest('[data-hero],[data-noreveal],[data-wipe],[data-img-reveal],[data-st],[data-pano]')) return;
    if (!/hidden|clip/.test(getComputedStyle(p.parentElement!).overflow)) return;
    p.classList.add('rv-pic');
    io!.observe(p.parentElement!);
  });

  $$(REVEAL)
    .forEach((el) => {
      if (el.closest('[data-hero]')) return;
      io!.observe(el);
    });

  /* safety net: if an element is above the fold it must be visible, IO or not */
  window.setTimeout(() => {
    $$('[data-rise],[data-fade],[data-line],[data-mask],[data-img-reveal],[data-wipe],.lines,.sec-head>.label,.rv-pic').forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const top = el.getBoundingClientRect().top;
      if (top < window.innerHeight * 0.95) el.classList.add('is-in');
    });
  }, 900);

  /* grouped stagger: children marked data-rise inside [data-stagger] */
  $$('[data-stagger]').forEach((group) => {
    const kids = Array.from(group.children) as HTMLElement[];
    kids.forEach((k, i) => { if (k.hasAttribute('data-rise')) k.style.transitionDelay = `${i * 0.08}s`; });
  });
}

function countUp(el: HTMLElement) {
  const target = parseFloat(el.getAttribute('data-count') || '0');
  const dec = (el.getAttribute('data-count') || '').includes('.') ? 1 : 0;
  const state = { v: 0 };
  gsap.to(state, {
    v: target, duration: 1.9, ease: 'power3.out',
    onUpdate() {
      el.textContent = state.v.toFixed(dec);
    },
  });
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·+—';
/* deciphers left to right; works on text nodes so markup inside the label
   (the terracotta dot) survives */
function scramble(el: HTMLElement) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: { n: Text; o: string }[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeValue?.trim()) nodes.push({ n: n as Text, o: n.nodeValue });
  }
  const total = nodes.reduce((s, x) => s + x.o.length, 0);
  if (!total) return;
  const dur = Math.min(520, 220 + total * 9);
  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / dur);
    const resolved = Math.floor(total * p);
    let i = 0;
    nodes.forEach(({ n, o }) => {
      let out = '';
      for (const ch of o) {
        const keep = i++ < resolved;
        out += keep || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      n.nodeValue = out;
    });
    if (p < 1) requestAnimationFrame(tick);
    else nodes.forEach(({ n, o }) => { n.nodeValue = o; });
  };
  requestAnimationFrame(tick);
}

/* ------------------------------------------------------------------
   HERO CHOREOGRAPHY
------------------------------------------------------------------ */
function hero() {
  const h = $('[data-hero]');
  if (!h) return;
  const img = $('.hero__img', h);
  const lines = $$('.lines .ln > span', h);
  const els = $$('[data-hero-item]', h);
  const scroll = $('.hero__scroll', h);

  if (reduce) {
    h.classList.add('is-in');
    $$('.lines', h).forEach((l) => l.classList.add('is-in'));
    els.forEach((e) => (e.style.opacity = '1'));
    return;
  }

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 });
  if (img) {
    tl.fromTo(img,
      { scale: 1.16, yPercent: 4, filter: 'brightness(.72)' },
      { scale: 1, yPercent: 0, filter: 'brightness(1)', duration: 2.1 },
      0
    );
  }
  const lineGroups = $$('.lines', h);
  if (lineGroups.length) {
    tl.add(() => lineGroups.forEach((g) => g.classList.add('is-in')), 0.45);
  }
  if (els.length) {
    tl.to(els, { opacity: 1, y: 0, duration: 1.2, stagger: 0.09 }, 0.95);
  }
  if (scroll) {
    tl.fromTo(scroll, { opacity: 0 }, { opacity: 1, duration: 1 }, 1.5);
  }

  /* scroll-out: the plate sinks and grows (on its wrapper, so it never fights
     the intro tween on the img), the copy is gone before the fold */
  const media = $('.hero__media', h);
  const inner = $('.hero__in', h);
  if (media) {
    gsap.to(media, {
      yPercent: 24, scale: 1.12, ease: 'none', force3D: true,
      /* scrub with a short catch-up: native touch scroll reports positions
         unevenly, and a raw scrub shows each step as a jump */
      scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: 0.6 },
    });
  }
  if (inner) {
    gsap.to(inner, {
      opacity: 0, y: -40, ease: 'none', force3D: true,
      scrollTrigger: { trigger: h, start: 'top top', end: '60% top', scrub: 0.6 },
    });
  }
}

/* ------------------------------------------------------------------
   CURSOR
------------------------------------------------------------------ */
function cursor() {
  if (window.matchMedia('(hover: none)').matches) return;
  const cur = $('.cur');
  if (!cur) return;
  const label = $('.cur__lbl', cur);
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.45, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.45, ease: 'power3' });

  window.addEventListener('mousemove', (e) => {
    cur.classList.add('is-visible');
    xTo(e.clientX); yTo(e.clientY);
  }, { passive: true });

  document.addEventListener('mouseleave', () => cur.classList.remove('is-visible'));

  document.addEventListener('mouseover', (e) => {
    const t = (e.target as HTMLElement)?.closest?.('[data-cursor]') as HTMLElement | null;
    if (t) {
      cur.classList.add('is-big');
      if (label) label.textContent = t.getAttribute('data-cursor') || '';
    } else {
      cur.classList.remove('is-big');
    }
  });

  document.addEventListener('mouseout', (e) => {
    const t = (e.target as HTMLElement)?.closest?.('[data-cursor]');
    if (t) cur.classList.remove('is-big');
  });
}

/* ------------------------------------------------------------------
   PARALLAX
------------------------------------------------------------------ */
function parallax() {
  if (reduce) return;
  $$('[data-parallax]').forEach((el) => {
    const amt = parseFloat(el.getAttribute('data-parallax') || '0.12');
    gsap.fromTo(el,
      { yPercent: -amt * 100 },
      {
        yPercent: amt * 100, ease: 'none',
        scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
      }
    );
  });

  /* panorama: the plate opens sideways from a centred strip while the photo settles */
  $$('[data-pano]').forEach((el) => {
    const st = () => ({ trigger: el, start: 'top bottom', end: 'top 15%', scrub: true });
    gsap.fromTo(el, { clipPath: 'inset(0% 24% 0% 24%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power3.inOut', scrollTrigger: st() });
    const pic = $('picture', el);
    if (pic) gsap.fromTo(pic, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: st() });
  });

  /* zoom: a background that settles as its section scrolls home */
  $$('[data-zoom]').forEach((el) => {
    gsap.fromTo(el, { scale: 1.25 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom bottom', scrub: true },
    });
  });
}

/* ------------------------------------------------------------------
   TOLERANCE RULER — scrubbed number readout
------------------------------------------------------------------ */
function ruler() {
  const root = $('[data-ruler]');
  if (!root) return;
  const stops = $$('[data-stop]', root);
  const readout = $('[data-ruler-num]', root);
  const unit = $('[data-ruler-unit]', root);
  const caption = $('[data-ruler-cap]', root);
  const needle = $('[data-ruler-needle]', root);
  if (!stops.length) return;

  const set = (i: number) => {
    const s = stops[i];
    stops.forEach((el, k) => el.setAttribute('aria-current', String(k === i)));
    if (readout) readout.textContent = s.getAttribute('data-val') || '';
    if (unit) unit.textContent = s.getAttribute('data-unit') || '';
    if (caption) caption.textContent = s.getAttribute('data-cap') || '';
    if (needle) needle.style.left = s.getAttribute('data-pos') + '%';
  };
  set(0);

  if (reduce) return;

  ScrollTrigger.create({
    trigger: root,
    start: 'top 70%',
    end: 'bottom 40%',
    onUpdate: (self) => {
      const i = Math.min(stops.length - 1, Math.floor(self.progress * stops.length));
      set(i);
    },
  });
}

/* ------------------------------------------------------------------
   DETAIL SCRUBBER — 5 states
------------------------------------------------------------------ */
function stages() {
  const root = $('[data-stages]');
  if (!root) return;
  const btns = $$('[data-stage-btn]', root);
  const imgs = $$('[data-stage-img]', root);
  const val = $('[data-stage-val]', root);
  const valUnit = $('[data-stage-unit]', root);
  const idx = $('[data-stage-idx]', root);
  const bar = $('[data-stage-bar]', root);
  const note = $('[data-stage-note]', root);
  if (!btns.length) return;

  const set = (i: number) => {
    btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
    const b = btns[i];
    if (val) val.textContent = b.getAttribute('data-val') || '';
    if (valUnit) valUnit.textContent = b.getAttribute('data-unit') || '';
    if (idx) idx.textContent = String(i + 1).padStart(2, '0');
    if (bar) bar.style.transform = `scaleX(${(i + 1) / btns.length})`;
    if (note) note.textContent = b.getAttribute('data-cap') || '';
  };
  set(0);
  btns.forEach((b, i) => b.addEventListener('click', () => set(i)));
}

/* ------------------------------------------------------------------
   STATEMENT — the pill in the sentence opens into the whole frame
   ------------------------------------------------------------------
   The frame is CSS-sticky inside a 300vh track. One layer covers the
   frame; at t=0 it is clipped to the empty slot in the sentence and its
   photo is offset/scaled so the crop equals a cover-fit pill. Clip and
   photo share one ease and timing, and both are linear in t between two
   states where the photo covers the clip, so it covers it all the way:
   no seam, no swap. Slot and layer live in the same sticky box, so their
   delta is scroll-independent: measure per refresh, interpolate for free.
------------------------------------------------------------------ */
function statement() {
  const root = $('[data-st]');
  if (!root) return;
  const pin = $('[data-st-pin]', root);
  const slot = $('[data-st-slot]', root);
  const layer = $('[data-st-layer]', root);
  const media = $('[data-st-media]', root);
  const img = media ? $<HTMLImageElement>('img', media) : null;
  if (!pin || !slot || !layer || !media || !img) return;

  if (reduce) { root.classList.add('is-in'); return; }
  ScrollTrigger.create({ trigger: pin, start: 'top 80%', once: true, onEnter: () => root.classList.add('is-in') });

  const geo = () => {
    const L = layer.getBoundingClientRect();
    const s = slot.getBoundingClientRect();
    const nw = img.naturalWidth || 4;
    const nh = img.naturalHeight || 3;
    const D = Math.max(L.width / nw, L.height / nh);
    /* the media box is the photo's whole cover size, centred on the layer:
       object-fit would crop it to the layer first, and on a portrait screen
       that cropped strip, shrunk to the pill, no longer covers it */
    Object.assign(media.style, {
      width: `${nw * D}px`, height: `${nh * D}px`,
      left: `${(L.width - nw * D) / 2}px`, top: `${(L.height - nh * D) / 2}px`,
    });
    return {
      clip: `inset(${s.top - L.top}px ${L.right - s.right}px ${L.bottom - s.bottom}px ${s.left - L.left}px round ${s.height / 2}px)`,
      x: s.left + s.width / 2 - (L.left + L.width / 2),
      y: s.top + s.height / 2 - (L.top + L.height / 2),
      k: Math.max(s.width / nw, s.height / nh) / D,
    };
  };

  const open = { duration: 0.56, ease: 'power2.inOut' };
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: pin, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
  })
    .to($$('[data-st-fade]', root), { opacity: 0, duration: 0.16 }, 0.02)
    .fromTo(layer, { clipPath: () => geo().clip }, { clipPath: 'inset(0px 0px 0px 0px round 2px)', ...open }, 0.04)
    .fromTo(media, { x: () => geo().x, y: () => geo().y, scale: () => geo().k }, { x: 0, y: 0, scale: 1, ...open }, 0.04)
    .to($('[data-st-shade]', root), { opacity: 1, duration: 0.3 }, 0.3)
    .to(media, { scale: 1.05, duration: 0.4 }, 0.6)
    .fromTo($('[data-st-over]', root), { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }, 0.62);

  /* the crop math needs the photo's real proportions */
  if (!img.complete) img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

/* ------------------------------------------------------------------
   METHOD SWITCHER — the list drives the frame
------------------------------------------------------------------ */
function methodSwitch() {
  const root = $('[data-switch]');
  if (!root) return;
  const items = $$('[data-switch-item]', root);
  const panels = $$('[data-switch-panel]', root);
  const idxEl = $('[data-switch-idx]', root);
  if (!items.length) return;

  const set = (i: number) => {
    items.forEach((el, k) => el.classList.toggle('is-on', k === i));
    panels.forEach((el, k) => el.classList.toggle('is-on', k === i));
    if (idxEl) idxEl.textContent = String(i + 1).padStart(2, '0');
  };
  set(0);

  items.forEach((el, i) => {
    el.addEventListener('mouseenter', () => set(i));
    el.addEventListener('focus', () => set(i));
    el.addEventListener('click', () => set(i));
  });

  /* as the block scrolls through, advance the open step */
  if (reduce) return;
  ScrollTrigger.create({
    trigger: $('.method__list', root) || root,
    start: 'top 65%',
    end: 'bottom 55%',
    onUpdate: (self) => {
      const i = Math.min(items.length - 1, Math.floor(self.progress * items.length));
      set(i);
    },
  });
}

/* ------------------------------------------------------------------
   PROJECT CONTACT STEPPER
------------------------------------------------------------------ */
function stepper() {
  const form = $('[data-form]') as HTMLFormElement | null;
  if (!form) return;
  const steps = $$('[data-step]', form);
  const bars = $('[data-step-bar]', form);
  const countEl = $('[data-step-count]', form);
  let i = 0;

  const paint = () => {
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    if (countEl) countEl.textContent = `0${i + 1} / 0${steps.length}`;
    if (bars) bars.style.transform = `scaleX(${(i + 1) / steps.length})`;
    /* last step: swap "Continuar" for the actual submit */
    form.classList.toggle('is-last', i === steps.length - 1);
  };
  paint();

  form.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-next]')) {
      const current = steps[i];
      const required = $$('input[required],textarea[required]', current);
      const bad = required.find((r) => !(r as HTMLInputElement).value.trim());
      if (bad) { bad.classList.add('is-err'); (bad as HTMLInputElement).focus(); return; }
      i = Math.min(steps.length - 1, i + 1);
      paint();
    }
    if (t.closest('[data-prev]')) { i = Math.max(0, i - 1); paint(); }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.classList.add('is-sent');
    const done = $('[data-sent]', form);
    if (done) done.classList.add('is-on');
  });
}

/* ------------------------------------------------------------------
   BOOT
------------------------------------------------------------------ */
function clean() {
  ctx?.revert();
  ctx = null;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  io?.disconnect();
}

function init() {
  clean();
  document.body.classList.remove('is-locked');
  initScroll();
  preloader();
  header();
  hashNav();
  clocks();
  reveals();
  hero();
  cursor();
  parallax();
  ruler();
  statement();
  methodSwitch();
  stages();
  stepper();
  ctx = gsap.context(() => {});
  ScrollTrigger.refresh();

  /* fonts and the reveal transitions change element heights after mount:
     re-measure so the statement's slot rect is the settled one */
  const remeasure = () => ScrollTrigger.refresh();
  if (document.fonts?.ready) document.fonts.ready.then(remeasure);
  window.setTimeout(remeasure, 1400);
}

document.addEventListener('astro:page-load', init);
if (!document.querySelector('astro-dev-toolbar')) {
  // fallback when transitions are not mounted
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
}
