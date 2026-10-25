/* ============================================================
   BUKU SKETSA — application
   Vanilla ES6+. No dependencies.
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;
  const docBody = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!finePointer) document.body.classList.add('is-touch');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ---------- storage (aman untuk mode privat) ---------- */
  const store = {
    get(key, fallback = null) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); return true; }
      catch { return false; }
    },
    getJSON(key, fallback = null) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    },
    setJSON(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch { return false; }
    },
    remove(key) { try { localStorage.removeItem(key); } catch { /* noop */ } }
  };

  /* ---------- bahasa ---------- */
  const params = new URLSearchParams(location.search);
  let lang = ((params.get('lang') || store.get('lang') || 'id') === 'en') ? 'en' : 'id';
  const missingKeys = new Set();
  const langHooks = [];

  function t(key, vars) {
    const table = I18N[lang] || I18N.id;
    let str = table[key];
    if (str === undefined) str = I18N.id[key];
    if (str === undefined) {
      if (!missingKeys.has(key)) {
        missingKeys.add(key);
        console.warn('[i18n] missing key:', key);
      }
      return key;
    }
    if (vars) {
      str = str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    }
    return str;
  }
  const tpl = (key, vars) => t(key, vars);
  const onLang = (fn) => langHooks.push(fn);

  const langBtn = $('#lang-toggle');

  function applyLang(next) {
    lang = next === 'en' ? 'en' : 'id';
    root.lang = lang;
    store.set('lang', lang);

    document.title = t('meta.title');
    const desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('meta.desc'));

    $$('[data-i18n]').forEach((el) => {
      const val = t(el.dataset.i18n);
      if (val !== undefined) el.textContent = val;
    });
    $$('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    $$('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });
    $$('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
    });

    if (langBtn) {
      langBtn.querySelector('.lang-label').textContent = lang === 'id' ? 'EN' : 'ID';
      langBtn.setAttribute('aria-label', t('a11y.lang'));
    }

    langHooks.forEach((fn) => {
      try { fn(); } catch (err) { console.warn('[i18n hook]', err); }
    });
  }

  /* ---------- utilitas ---------- */
  const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();

  function relativeTime(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t('time.now');
    if (mins < 60) return tpl('time.min', { n: mins });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return tpl('time.hour', { n: hours });
    const days = Math.floor(hours / 24);
    if (days < 7) return tpl('time.day', { n: days });
    return tpl('time.date', {
      d: new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
        day: 'numeric', month: 'short', year: 'numeric'
      }).format(new Date(ts))
    });
  }

  function repoUpdated(dateStr) {
    if (!dateStr) return '';
    const days = Math.floor((Date.now() - Date.parse(dateStr)) / 86400000);
    let when;
    if (days <= 0) when = t('gh.today');
    else if (days === 1) when = t('gh.yesterday');
    else if (days < 30) when = tpl('gh.days', { n: days });
    else if (days < 365) when = tpl('gh.months', { n: Math.floor(days / 30) });
    else when = tpl('gh.years', { n: Math.floor(days / 365) });
    return tpl('gh.updated', { when });
  }

  /* ============================================================
     HAPTIC & AUDIO GRAPH STATE
     ============================================================ */
  let hapticsOn = store.get('prefs-haptics', 'on') !== 'off';
  let hapticBusy = false;

  function haptic(ms = 12) {
    if (!hapticsOn || hapticBusy) return false;
    let ok = false;
    try {
      if (typeof navigator.vibrate === 'function') {
        hapticBusy = true;
        ok = navigator.vibrate(ms) !== false;
      }
    } catch { ok = false; }
    finally { hapticBusy = false; }
    if (ok) unlockAch('hapticFull');
    return ok;
  }

  let audioGraph = null;
  let audioMuffled = false;

  function muffleAudio(open) {
    audioMuffled = Boolean(open);
    if (!audioGraph || !audioGraph.filter) return;
    try {
      const { ctx, filter } = audioGraph;
      const now = ctx.currentTime;
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.linearRampToValueAtTime(open ? 800 : 20000, now + 0.25);
    } catch { /* AudioContext bisa ditutup browser */ }
  }

  /* ============================================================
     SOUND FX (default mati)
     ============================================================ */
  const SoundFX = (() => {
    let ctx = null;
    let noise = null;
    let lastChalk = 0;
    let enabled = store.get('sound-fx') === 'on';

    function getCtx() {
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
      } catch { return null; }
    }
    function mkNoise(c) {
      if (noise) return noise;
      const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.2), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noise = b;
      return b;
    }
    function click() {
      if (!enabled) return;
      const c = getCtx(); if (!c) return;
      const time = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(720, time);
      g.gain.setValueAtTime(0.015, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
      o.connect(g).connect(c.destination);
      o.start(time); o.stop(time + 0.06);
    }
    function chalk(speed = 0) {
      if (!enabled) return;
      const now = performance.now();
      if (now - lastChalk < 45) return;
      lastChalk = now;
      const c = getCtx(); if (!c) return;
      const time = c.currentTime;
      const s = clamp(speed, 0, 3);
      const src = c.createBufferSource();
      src.buffer = mkNoise(c);
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 700 + s * 500 + Math.random() * 200;
      f.Q.value = 0.8;
      const g = c.createGain();
      const vol = 0.0035 + Math.min(1, s / 3) * 0.008;
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
      src.connect(f).connect(g).connect(c.destination);
      src.start(time); src.stop(time + 0.055);
    }
    function paper() {
      if (!enabled) return;
      const c = getCtx(); if (!c) return;
      const time = c.currentTime;
      const s = c.createBufferSource();
      s.buffer = mkNoise(c);
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(520, time);
      f.frequency.exponentialRampToValueAtTime(2400, time + 0.12);
      const g = c.createGain();
      g.gain.setValueAtTime(0.018, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      s.connect(f).connect(g).connect(c.destination);
      s.start(time); s.stop(time + 0.15);
    }
    function thud() {
      if (!enabled) return;
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(132, t);
      o.frequency.exponentialRampToValueAtTime(78, t + 0.16);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.2);
      const n = c.createBufferSource();
      n.buffer = mkNoise(c);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.03, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      n.connect(lp).connect(ng).connect(c.destination);
      n.start(t); n.stop(t + 0.13);
    }
    function shutter() {
      if (!enabled) return;
      const c = getCtx(); if (!c) return;
      const t = c.currentTime;
      const s = c.createBufferSource();
      s.buffer = mkNoise(c);
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(3200, t);
      f.frequency.exponentialRampToValueAtTime(650, t + 0.11);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.026, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      s.connect(f).connect(g).connect(c.destination);
      s.start(t); s.stop(t + 0.12);
      const o = c.createOscillator();
      const og = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(190, t);
      og.gain.setValueAtTime(0.007, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      o.connect(og).connect(c.destination);
      o.start(t); o.stop(t + 0.035);
    }
    return {
      click, chalk, paper, thud, shutter,
      isOn: () => enabled,
      toggle() {
        enabled = !enabled;
        store.set('sound-fx', enabled ? 'on' : 'off');
        if (enabled) { getCtx(); click(); }
        return enabled;
      },
      unlock() { getCtx(); }
    };
  })();
  window.addEventListener('pointerdown', () => SoundFX.unlock(), { once: true, passive: true });

  /* ============================================================
     TOAST
     ============================================================ */
  const toastStack = $('#toast-stack');
  function showToast(message, opts = {}) {
    if (!toastStack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = opts.icon || '💡';

    const copy = document.createElement('div');
    copy.className = 'toast-body';
    const title = document.createElement('strong');
    title.className = 'toast-title';
    title.textContent = opts.title || t('ach.toastTitle');
    const text = document.createElement('span');
    text.className = 'toast-text';
    text.textContent = message;
    copy.append(title, text);

    const bar = document.createElement('span');
    bar.className = 'toast-progress';
    bar.setAttribute('aria-hidden', 'true');

    el.append(icon, copy, bar);
    toastStack.append(el);
    while (toastStack.children.length > 3) toastStack.firstElementChild.remove();

    const kill = () => {
      if (!el.isConnected || el.classList.contains('is-out')) return;
      el.classList.add('is-out');
      window.setTimeout(() => el.remove(), 320);
    };
    const timer = window.setTimeout(kill, opts.ms || 5200);
    el.addEventListener('click', () => { window.clearTimeout(timer); kill(); });
  }

  /* ============================================================
     ACHIEVEMENTS
     ============================================================ */
  const ACH_KEY = 'achievements-v1';
  const storedAchievements = store.getJSON(ACH_KEY, []);
  let unlocked = new Set(Array.isArray(storedAchievements) ? storedAchievements : []);
  const achModal = $('#achievements-modal');

  function updateAchCount() {
    const text = `${unlocked.size}/${ACHIEVEMENTS.length}`;
    const count = $('#ach-count');
    if (count) count.textContent = text;
    const progress = $('#ach-progress');
    if (progress) progress.textContent = tpl('ach.progress', { a: unlocked.size, b: ACHIEVEMENTS.length });
  }

  function renderAchList() {
    const list = $('#ach-list');
    if (!list) return;
    list.innerHTML = '';
    ACHIEVEMENTS.forEach((a) => {
      const isOn = unlocked.has(a.id);
      const li = document.createElement('li');
      li.className = `ach-item${isOn ? ' is-unlocked' : ''}`;

      const icon = document.createElement('span');
      icon.className = 'ach-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = isOn ? a.icon : '🔒';

      const copy = document.createElement('div');
      copy.className = 'ach-copy';
      const title = document.createElement('strong');
      title.textContent = a.name[lang] || a.name.id;
      const desc = document.createElement('small');
      desc.textContent = isOn ? (a.desc[lang] || a.desc.id) : t('ach.locked');
      copy.append(title, desc);

      li.append(icon, copy);
      list.append(li);
    });
    updateAchCount();
  }

  function unlockAch(id) {
    if (unlocked.has(id)) return;
    const achievement = ACHIEVEMENTS.find((a) => a.id === id);
    if (!achievement) return;
    unlocked.add(id);
    store.setJSON(ACH_KEY, Array.from(unlocked));
    updateAchCount();
    if (achModal && achModal.open) renderAchList();
    const name = achievement.name[lang] || achievement.name.id;
    const desc = achievement.desc[lang] || achievement.desc.id;
    showToast(`${name} — ${desc}`, { icon: achievement.icon, title: t('ach.toastTitle') });
    SoundFX.paper();
    if (id !== 'hapticFull') haptic(10);
  }

  function syncScrollLock() {
    docBody.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
  }

  /* ============================================================
     LOADER
     ============================================================ */
  function initLoader() {
    const loader = $('#loader');
    if (!loader) return;
    let hidden = false;
    const hide = () => {
      if (hidden) return;
      hidden = true;
      loader.classList.add('is-done');
      window.setTimeout(() => loader.remove(), 650);
      docBody.classList.add('is-ready');
    };
    window.setTimeout(hide, reduceMotion ? 80 : 850);
    window.addEventListener('load', () => window.setTimeout(hide, reduceMotion ? 40 : 180), { once: true });
    window.setTimeout(hide, 1800);
  }

  /* ============================================================
     THEME
     ============================================================ */
  const themeBtn = $('#theme-toggle');
  const themeMeta = $('#theme-color');

  function updateThemeUI() {
    const dark = root.classList.contains('dark-theme');
    if (themeBtn) {
      const sun = $('.theme-icon-sun', themeBtn);
      const moon = $('.theme-icon-moon', themeBtn);
      if (sun) sun.hidden = dark;
      if (moon) moon.hidden = !dark;
      themeBtn.setAttribute('aria-label', t(dark ? 'theme.toLight' : 'theme.toDark'));
      themeBtn.setAttribute('aria-pressed', String(dark));
    }
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#141c1a' : '#f4ecd8');
  }

  function applyTheme(dark, options = {}) {
    root.classList.toggle('dark-theme', dark);
    root.dataset.theme = dark ? 'dark' : 'light';
    updateThemeUI();
    if (options.persist !== false) store.set('theme', dark ? 'dark' : 'light');
    if (options.announce) {
      SoundFX.click();
      unlockAch('nightOwl');
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { dark } }));
  }

  function initTheme() {
    applyTheme(root.classList.contains('dark-theme'), { persist: false });
    themeBtn?.addEventListener('click', () => {
      applyTheme(!root.classList.contains('dark-theme'), { announce: true });
    });
    onLang(updateThemeUI);
  }

  /* ============================================================
     NAVIGATION
     ============================================================ */
  const mapNav = $('#map-nav');
  const navToggle = $('#nav-toggle');
  const navBackdrop = $('#nav-backdrop');
  const drawerClose = $('#drawer-close');
  let navOpen = false;

  function setNav(open) {
    if (!mapNav || !navToggle) return;
    navOpen = open;
    mapNav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    docBody.classList.toggle('nav-open', open);
    if (navBackdrop) navBackdrop.hidden = !open;
    if (open) {
      window.setTimeout(() => drawerClose?.focus(), 80);
    } else if (mapNav.contains(document.activeElement)) {
      navToggle.focus();
    }
  }

  function initNav() {
    navToggle?.addEventListener('click', () => {
      SoundFX.click();
      setNav(!navOpen);
    });
    drawerClose?.addEventListener('click', () => setNav(false));
    navBackdrop?.addEventListener('click', () => setNav(false));
    $$('.map-nodes a').forEach((a) => a.addEventListener('click', () => {
      SoundFX.click();
      if (navOpen) setNav(false);
    }));
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
      if (navOpen) setNav(false);
    }));
    window.addEventListener('resize', () => {
      if (window.innerWidth > 979 && navOpen) setNav(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navOpen) setNav(false);
      if (e.key === 'Tab' && navOpen && mapNav) {
        const focusables = $$('a[href], button:not([disabled])', mapNav).filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });
  }

  /* ---------- scroll: progress, nav aktif, back-to-top ---------- */
  function initScroll() {
    const header = $('#header');
    const progress = $('#ink-progress');
    const mapLine = $('#map-line');
    const backTop = $('#back-to-top');
    const sections = ['hero', 'about', 'skills', 'projects', 'gallery', 'journey', 'contact', 'guestbook']
      .map((id) => document.getElementById(id)).filter(Boolean);
    const navLinks = $$('.map-nodes a');
    const ribbon = $('.book-ribbon');
    let ticking = false;
    let lastY = window.scrollY || 0;
    let lastT = performance.now();
    let ribbonTimer = null;
    let fastTimer = null;

    function update() {
      const y = window.scrollY || window.pageYOffset;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? clamp((y / max) * 100, 0, 100) : 0;
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      const dy = y - lastY;
      const velocity = Math.abs(dy) / Math.min(dt, 120);

      if (progress) progress.style.width = `${p}%`;
      if (mapLine) mapLine.style.strokeDashoffset = String(720 - (720 * p) / 100);
      header?.classList.toggle('is-scrolled', y > 10);
      backTop?.classList.toggle('is-visible', y > 650);

      if (!reduceMotion) {
        if (ribbon && Math.abs(dy) > 1) {
          const rot = clamp(-dy * 0.08, -18, 18);
          ribbon.style.setProperty('--ribbon-rotate', `${rot.toFixed(2)}deg`);
          window.clearTimeout(ribbonTimer);
          ribbonTimer = window.setTimeout(() => ribbon.style.setProperty('--ribbon-rotate', '0deg'), 400);
        }
        if (progress && velocity > 0.6) {
          progress.classList.add('is-fast');
          window.clearTimeout(fastTimer);
          fastTimer = window.setTimeout(() => progress.classList.remove('is-fast'), 200);
        }
      }
      lastY = y;
      lastT = now;

      let active = 'hero';
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 160 && rect.bottom > 160) {
          active = section.id === 'guestbook' ? 'contact' : section.id;
          break;
        }
      }
      navLinks.forEach((a) => {
        const on = a.dataset.section === active;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });

      if (y > 240 && y + window.innerHeight >= document.documentElement.scrollHeight - 100) {
        unlockAch('explorer');
      }
      ticking = false;
    }

    const request = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    backTop?.addEventListener('click', () => {
      SoundFX.click();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    update();
  }

  /* ============================================================
     REVEAL ON SCROLL
     ============================================================ */
  function initReveal() {
    const items = $$('[data-reveal]');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ============================================================
     PARALLAX (halus, hanya mouse)
     ============================================================ */
  function initParallax() {
    if (!finePointer || reduceMotion) return;

    $$('[data-tilt]').forEach((el) => {
      let frame = null;
      el.addEventListener('pointermove', (e) => {
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty('--ry', `${(x * 4).toFixed(2)}deg`);
          el.style.setProperty('--rx', `${(-y * 4).toFixed(2)}deg`);
          el.style.setProperty('--sx', `${(x * 14).toFixed(1)}px`);
          el.style.setProperty('--sy', `${(y * 10).toFixed(1)}px`);
        });
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--sx', '0px');
        el.style.setProperty('--sy', '0px');
      });
    });

    $$('[data-parallax]').forEach((el) => {
      const host = el.parentElement;
      if (!host) return;
      const max = parseFloat(el.dataset.parallax) || 8;
      let frame = null;
      host.addEventListener('pointermove', (e) => {
        if (el.classList.contains('dragging')) return;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
          const y = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
          el.style.setProperty('--py', `${(x * max).toFixed(2)}deg`);
          el.style.setProperty('--px', `${(-y * max).toFixed(2)}deg`);
          el.style.setProperty('--sx', `${(x * 10).toFixed(1)}px`);
          el.style.setProperty('--sy', `${(y * 7).toFixed(1)}px`);
        });
      });
      host.addEventListener('pointerleave', () => {
        el.style.setProperty('--py', '0deg');
        el.style.setProperty('--px', '0deg');
        el.style.setProperty('--sx', '0px');
        el.style.setProperty('--sy', '0px');
      });
    });
  }

  /* ============================================================
     SKILLS TOOLTIP
     ============================================================ */
  function initSkills() {
    const tip = $('#skill-tip');
    const nameEl = $('#skill-tip-name');
    const levelEl = $('#skill-tip-level');
    const noteEl = $('#skill-tip-note');
    const fillEl = $('#skill-tip-fill');
    if (!tip || !nameEl || !levelEl || !noteEl || !fillEl) return;

    let hideTimer = null;
    let activeBtn = null;

    function place(btn) {
      const r = btn.getBoundingClientRect();
      const width = 250;
      const height = tip.offsetHeight || 160;
      const left = clamp(r.left + r.width / 2 - width / 2, 12, window.innerWidth - width - 12);
      let top = r.top - height - 14;
      if (top < 80) top = r.bottom + 14;
      top = clamp(top, 76, window.innerHeight - height - 12);
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    }

    function show(btn) {
      window.clearTimeout(hideTimer);
      if (activeBtn && activeBtn !== btn) activeBtn.classList.remove('is-open');
      activeBtn = btn;
      const level = Number(btn.dataset.level) || 0;
      const key = btn.dataset.skill;
      nameEl.textContent = btn.textContent.trim();
      levelEl.textContent = `${level}%`;
      noteEl.textContent = t(`skill.${key}.note`);
      fillEl.style.width = '0%';
      tip.classList.add('show');
      tip.setAttribute('aria-hidden', 'false');
      btn.classList.add('is-open');
      btn.setAttribute('aria-describedby', 'skill-tip');
      place(btn);
      requestAnimationFrame(() => { fillEl.style.width = `${level}%`; });
    }

    function hide(delay = 0) {
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        tip.classList.remove('show');
        tip.setAttribute('aria-hidden', 'true');
        if (activeBtn) {
          activeBtn.classList.remove('is-open');
          activeBtn.removeAttribute('aria-describedby');
          activeBtn = null;
        }
      }, delay);
    }

    $$('.skill-tag').forEach((btn) => {
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        show(btn);
      });
      btn.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        hide(120);
      });
      btn.addEventListener('focus', () => show(btn));
      btn.addEventListener('blur', () => hide(80));
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (activeBtn === btn && tip.classList.contains('show')) {
          hide();
        } else {
          show(btn);
          if (e.pointerType === 'touch') {
            window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(() => hide(), 4200);
          }
        }
      });
    });

    window.addEventListener('scroll', () => hide(), { passive: true });
    window.addEventListener('resize', () => hide());
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.skill-tag') && !e.target.closest('#skill-tip')) hide();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hide();
    });
    onLang(() => hide());
  }

  /* ============================================================
     DOODLE CANVAS
     ============================================================ */
  function initDoodle() {
    const canvas = $('#doodle-canvas');
    const toggleBtn = $('#doodle-toggle');
    const saveBtn = $('#doodle-save');
    const zenBtn = $('#doodle-zen');
    const clearBtn = $('#doodle-clear');
    const undoBtn = $('#doodle-undo');
    const redoBtn = $('#doodle-redo');
    const eraserBtn = $('#doodle-eraser');
    const toolbar = $('.doodle-toolbar');
    const paletteBtns = $$('.ink-swatch');
    const brushBtns = $$('.brush-tool');
    const zenBar = $('#zen-bar');
    const zenExit = $('#zen-exit');
    if (!canvas || !toggleBtn) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const STORE_KEY = 'doodle-v1';
    const THEME_KEY = 'doodle-theme-v1';
    const COLOR_KEY = 'doodle-color-v1';
    const TOOL_KEY = 'doodle-tool-v1';
    const HISTORY_MAX = 20;
    const INKS = {
      black: { light: '#2b2b2b', dark: '#f2ead6' },
      brick: { light: '#b23a0c', dark: '#ff9a6b' },
      navy: { light: '#1e3a8a', dark: '#8ab4ff' },
      moss: { light: '#4d7c0f', dark: '#a3e635' },
      plum: { light: '#6b21a8', dark: '#d8b4fe' }
    };
    const TOOLS = ['charcoal', 'marker', 'water'];
    const supportsFilter = 'filter' in ctx;

    let active = false;
    let drawing = false;
    let last = null;
    let lastTime = 0;
    let lastMoveAt = 0;
    let saveTimer = null;
    let clearTimer = null;
    let zen = false;
    let wasActive = false;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let inkKey = INKS[store.get(COLOR_KEY, 'black')] ? store.get(COLOR_KEY, 'black') : 'black';
    let tool = TOOLS.includes(store.get(TOOL_KEY, 'charcoal')) ? store.get(TOOL_KEY, 'charcoal') : 'charcoal';
    let erasing = false;
    let eraseTimer = null;
    let history = [];
    let redoStack = [];
    let bleedTimer = null;
    let renderToken = 0;

    const isDark = () => root.classList.contains('dark-theme');
    const themeName = () => (isDark() ? 'dark' : 'light');
    const hexToRgb = (hex) => {
      const n = parseInt(hex.slice(1), 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    };

    function readColor() {
      return INKS[inkKey][isDark() ? 'dark' : 'light'];
    }

    function applyToolStyle() {
      const color = readColor();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.globalAlpha = tool === 'charcoal' ? 0.88 : tool === 'water' ? 0.58 : 1;
      ctx.lineCap = tool === 'marker' ? 'square' : 'round';
      ctx.lineJoin = tool === 'marker' ? 'miter' : 'round';
      if (supportsFilter) {
        try { ctx.filter = tool === 'water' ? 'blur(1.2px)' : 'none'; }
        catch { /* filter tidak didukung */ }
      }
    }

    function resetCtxStyle() {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (supportsFilter) {
        try { ctx.filter = 'none'; }
        catch { /* noop */ }
      }
    }

    function applyInkUI() {
      paletteBtns.forEach((btn) => {
        const on = btn.dataset.ink === inkKey;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }

    function applyToolUI() {
      brushBtns.forEach((btn) => {
        const on = btn.dataset.tool === tool;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-checked', String(on));
      });
      if (eraserBtn) {
        eraserBtn.setAttribute('aria-pressed', String(erasing));
        eraserBtn.classList.toggle('is-active', erasing);
      }
    }

    function updateHistoryButtons() {
      if (undoBtn) undoBtn.disabled = history.length === 0;
      if (redoBtn) redoBtn.disabled = redoStack.length === 0;
    }

    function pushHistory() {
      try {
        history.push(canvas.toDataURL('image/png'));
        if (history.length > HISTORY_MAX) history.shift();
        redoStack = [];
        updateHistoryButtons();
      } catch { /* kanvas belum siap */ }
    }

    function restoreSnapshot(url) {
      if (!url) return;
      const token = ++renderToken;
      const img = new Image();
      img.onload = () => {
        if (token !== renderToken) return;
        try {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          ctx.restore();
          persist();
        } catch (err) { console.warn('[doodle] undo', err); }
      };
      img.src = url;
    }

    function undo() {
      if (!history.length) return;
      try {
        redoStack.push(canvas.toDataURL('image/png'));
        if (redoStack.length > HISTORY_MAX) redoStack.shift();
      } catch { /* noop */ }
      restoreSnapshot(history.pop());
      updateHistoryButtons();
      unlockAch('undoMaster');
      showToast(t('doodle.undone'), { icon: '↶', title: t('toast.info'), ms: 1700 });
      SoundFX.click();
    }

    function redo() {
      if (!redoStack.length) return;
      try {
        history.push(canvas.toDataURL('image/png'));
        if (history.length > HISTORY_MAX) history.shift();
      } catch { /* noop */ }
      restoreSnapshot(redoStack.pop());
      updateHistoryButtons();
      showToast(t('doodle.redone'), { icon: '↷', title: t('toast.info'), ms: 1700 });
      SoundFX.click();
    }

    function persist() {
      if (!canvas.width) return;
      try {
        store.set(STORE_KEY, canvas.toDataURL('image/png'));
        store.set(THEME_KEY, themeName());
      } catch { /* kuota penuh — diamkan */ }
    }

    function schedulePersist() {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(persist, 650);
    }

    function setActive(on) {
      active = on;
      canvas.classList.toggle('active', on);
      toggleBtn.classList.toggle('active', on);
      toggleBtn.setAttribute('aria-pressed', String(on));
      toolbar?.classList.toggle('is-open', on);
      const label = toggleBtn.querySelector('.tool-label');
      if (label) label.textContent = t(on ? 'doodle.stop' : 'doodle.toggle');
      canvas.setAttribute('aria-label', t(on ? 'a11y.canvasActive' : 'a11y.canvas'));
      if (!on) {
        setErasing(false);
        stopBleed();
      }
    }

    function resetClearBtn() {
      window.clearTimeout(clearTimer);
      if (!clearBtn) return;
      clearBtn.classList.remove('confirming');
      const label = clearBtn.querySelector('.tool-label');
      if (label) label.textContent = t('doodle.clear');
    }

    function point(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function eraseAt(p, prev) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      if (supportsFilter) ctx.filter = 'none';
      ctx.fillStyle = '#000';
      ctx.strokeStyle = '#000';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
      ctx.fill();
      if (prev) {
        ctx.lineWidth = 40;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    function resetEraseTimer() {
      window.clearTimeout(eraseTimer);
      if (!erasing) return;
      eraseTimer = window.setTimeout(() => setErasing(false), 6000);
    }

    function setErasing(on) {
      const changed = erasing !== on;
      erasing = on;
      if (on && !active) {
        active = true;
        canvas.classList.add('active');
        toggleBtn.classList.add('active');
        toggleBtn.setAttribute('aria-pressed', 'true');
        toolbar?.classList.add('is-open');
        const label = toggleBtn.querySelector('.tool-label');
        if (label) label.textContent = t('doodle.stop');
        canvas.setAttribute('aria-label', t('a11y.canvasActive'));
      }
      canvas.classList.toggle('erasing', on);
      applyToolUI();
      if (changed && on) {
        resetEraseTimer();
        showToast(t('doodle.eraserOn'), { icon: '🧽', title: t('toast.info'), ms: 1800 });
      } else if (changed && !on) {
        window.clearTimeout(eraseTimer);
        showToast(t('doodle.eraserOff'), { icon: '🧽', title: t('toast.info'), ms: 1800 });
      }
      if (changed) SoundFX.click();
    }

    function startBleed() {
      stopBleed();
      if (reduceMotion || erasing || tool === 'marker') return;
      bleedTimer = window.setInterval(() => {
        if (!drawing || !last || erasing) return;
        const idle = performance.now() - lastMoveAt;
        if (idle < 420) return;
        const age = Math.min(1, (idle - 420) / 1600);
        const r = 6 + age * 10;
        try {
          ctx.save();
          if (supportsFilter) ctx.filter = 'blur(1.5px)';
          const gradient = ctx.createRadialGradient(last.x, last.y, 1, last.x, last.y, r);
          gradient.addColorStop(0, readColor());
          gradient.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.07;
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(last.x, last.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } catch { /* noop */ }
      }, 140);
    }

    function stopBleed() {
      if (bleedTimer) {
        window.clearInterval(bleedTimer);
        bleedTimer = null;
      }
    }

    function mapTheme(fromDark, toDark) {
      if (!canvas.width || !canvas.height || fromDark === toDark) return;
      const from = Object.values(INKS).map((i) => hexToRgb(fromDark ? i.dark : i.light));
      const to = Object.values(INKS).map((i) => hexToRgb(toDark ? i.dark : i.light));
      try {
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const px = img.data;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 4) continue;
          let best = -1;
          let bestDist = Infinity;
          for (let j = 0; j < from.length; j++) {
            const d = (px[i] - from[j].r) ** 2
              + (px[i + 1] - from[j].g) ** 2
              + (px[i + 2] - from[j].b) ** 2;
            if (d < bestDist) { bestDist = d; best = j; }
          }
          if (best >= 0 && bestDist < 150 * 150) {
            px[i] = to[best].r;
            px[i + 1] = to[best].g;
            px[i + 2] = to[best].b;
          }
        }
        ctx.putImageData(img, 0, 0);
        persist();
      } catch (err) { console.warn('[doodle] recolor', err); }
    }

    function sizeCanvas() {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width));
      const h = Math.max(1, Math.round(r.height));
      let prev = null;
      if (canvas.width && canvas.height) {
        prev = document.createElement('canvas');
        prev.width = canvas.width;
        prev.height = canvas.height;
        prev.getContext('2d').drawImage(canvas, 0, 0);
      }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (prev && prev.width) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(prev, 0, 0, prev.width, prev.height, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }

    function restore() {
      const data = store.get(STORE_KEY);
      if (!data) { updateHistoryButtons(); return; }
      const img = new Image();
      img.onload = () => {
        try {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          ctx.restore();
          const storedTheme = store.get(THEME_KEY);
          const now = themeName();
          if (!storedTheme && now === 'dark') mapTheme(false, true);
          else if (storedTheme && storedTheme !== now) mapTheme(storedTheme === 'dark', now === 'dark');
          store.set(THEME_KEY, now);
          history = [];
          redoStack = [];
          updateHistoryButtons();
        } catch (err) { console.warn('[doodle] restore', err); }
      };
      img.src = data;
    }

    function beginStroke(e) {
      if (!active) return;
      e.preventDefault();
      pushHistory();
      drawing = true;
      last = point(e);
      lastTime = performance.now();
      lastMoveAt = lastTime;
      if (erasing) {
        eraseAt(last);
        resetEraseTimer();
      } else {
        applyToolStyle();
        const dot = tool === 'marker' ? 2.4 : tool === 'water' ? 3 : 1.6;
        ctx.beginPath();
        ctx.arc(last.x, last.y, dot, 0, Math.PI * 2);
        ctx.fill();
        resetCtxStyle();
        SoundFX.chalk(0.4);
        unlockAch('firstStroke');
        startBleed();
      }
      try { canvas.setPointerCapture(e.pointerId); } catch { /* noop */ }
    }

    function moveStroke(e) {
      if (!active || !drawing || !last) return;
      e.preventDefault();
      const p = point(e);
      if (erasing) {
        eraseAt(p, last);
        last = p;
        lastMoveAt = performance.now();
        resetEraseTimer();
        return;
      }
      const dist = Math.hypot(p.x - last.x, p.y - last.y);
      if (dist < 0.4) return;
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      const speed = dist / dt;
      applyToolStyle();
      let width;
      if (tool === 'marker') width = clamp(6.4 - speed * 0.5, 4.8, 6.4);
      else if (tool === 'water') width = clamp(7.5 - speed * 0.7, 4.5, 7.5);
      else width = clamp(4.6 - speed * 2.1, 1.4, 4.6);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.quadraticCurveTo(last.x, last.y, (last.x + p.x) / 2, (last.y + p.y) / 2);
      ctx.stroke();
      SoundFX.chalk(speed);
      last = p;
      lastTime = now;
      lastMoveAt = now;
    }

    function endStroke(e) {
      if (!drawing) return;
      drawing = false;
      stopBleed();
      if (e && e.pointerId !== undefined) {
        try { canvas.releasePointerCapture(e.pointerId); } catch { /* noop */ }
      }
      last = null;
      resetCtxStyle();
      if (erasing) resetEraseTimer();
      schedulePersist();
      updateHistoryButtons();
    }

    function exportPng() {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const c = out.getContext('2d');
      c.fillStyle = cssVar('--paper') || '#f4ecd8';
      c.fillRect(0, 0, out.width, out.height);
      c.strokeStyle = root.classList.contains('dark-theme') ? 'rgba(242,234,214,.07)' : 'rgba(43,43,43,.07)';
      c.lineWidth = Math.max(1, out.width / 900);
      const step = out.height / 18;
      for (let y = step; y < out.height; y += step) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(out.width, y); c.stroke();
      }
      c.drawImage(canvas, 0, 0);
      c.setTransform(1, 0, 0, 1, 0, 0);
      const fs = Math.max(12, Math.round(out.width / 55));
      c.font = `${fs}px Caveat, cursive`;
      c.fillStyle = cssVar('--ink-faint') || '#675f51';
      c.textAlign = 'right';
      c.fillText('Irkham.dev — buku sketsa', out.width - fs * 1.4, out.height - fs * 1.1);

      out.toBlob((blob) => {
        if (!blob) return;
        const date = new Date().toISOString().slice(0, 10);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `coretan-irkham-${date}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        showToast(t('doodle.exported'), { icon: '💾', title: t('toast.info') });
        unlockAch('saver');
        haptic(12);
      }, 'image/png');
      persist();
      SoundFX.paper();
    }

    applyInkUI();
    applyToolUI();
    updateHistoryButtons();
    sizeCanvas();
    restore();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(sizeCanvas, 160);
    });
    window.addEventListener('orientationchange', () => window.setTimeout(sizeCanvas, 260));
    window.addEventListener('load', () => window.setTimeout(sizeCanvas, 180));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.setTimeout(sizeCanvas, 60)).catch(() => {});
    }

    toggleBtn.addEventListener('click', () => {
      setActive(!active);
      SoundFX.click();
    });
    undoBtn?.addEventListener('click', undo);
    redoBtn?.addEventListener('click', redo);
    saveBtn?.addEventListener('click', exportPng);

    paletteBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        inkKey = INKS[btn.dataset.ink] ? btn.dataset.ink : 'black';
        store.set(COLOR_KEY, inkKey);
        applyInkUI();
        SoundFX.click();
        if (inkKey !== 'black') unlockAch('paletteFirst');
      });
    });

    brushBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tool = TOOLS.includes(btn.dataset.tool) ? btn.dataset.tool : 'charcoal';
        store.set(TOOL_KEY, tool);
        if (erasing) setErasing(false);
        applyToolUI();
        SoundFX.click();
      });
    });

    eraserBtn?.addEventListener('click', () => setErasing(!erasing));

    clearBtn?.addEventListener('click', () => {
      if (!clearBtn.classList.contains('confirming')) {
        clearBtn.classList.add('confirming');
        const label = clearBtn.querySelector('.tool-label');
        if (label) label.textContent = t('doodle.clearConfirm');
        clearTimer = window.setTimeout(resetClearBtn, 3200);
        SoundFX.click();
        return;
      }
      pushHistory();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      persist();
      resetClearBtn();
      showToast(t('doodle.cleared'), { icon: '🗑', title: t('toast.info'), ms: 3200 });
      haptic(10);
      SoundFX.paper();
    });

    canvas.addEventListener('pointerdown', beginStroke);
    canvas.addEventListener('pointermove', moveStroke);
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
    canvas.addEventListener('pointerleave', (e) => {
      if (drawing && e.pointerType === 'mouse' && e.buttons === 0) endStroke(e);
    });
    canvas.addEventListener('contextmenu', (e) => {
      if (!active) return;
      e.preventDefault();
      setErasing(!erasing);
    });

    const hero = $('#hero');
    hero?.addEventListener('contextmenu', (e) => {
      if (active) return;
      if (e.target.closest('a, button, input, textarea, select')) return;
      e.preventDefault();
      setActive(true);
      setErasing(true);
    });

    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault();
        redo();
      }
    });

    document.addEventListener('themechange', (e) => {
      const dark = Boolean(e.detail?.dark);
      const prev = store.get(THEME_KEY) || (dark ? 'light' : 'dark');
      const fromDark = prev === 'dark';
      if (fromDark !== dark) mapTheme(fromDark, dark);
      store.set(THEME_KEY, dark ? 'dark' : 'light');
      history = [];
      redoStack = [];
      updateHistoryButtons();
    });

    function enterZen() {
      if (zen) return;
      zen = true;
      wasActive = active;
      docBody.classList.add('zen-mode');
      if (zenBar) zenBar.hidden = false;
      setActive(true);
      requestAnimationFrame(() => window.setTimeout(sizeCanvas, 80));
      unlockAch('zen');
      SoundFX.paper();
      window.setTimeout(() => zenExit?.focus(), 120);
    }
    function exitZen() {
      if (!zen) return;
      zen = false;
      docBody.classList.remove('zen-mode');
      if (zenBar) zenBar.hidden = true;
      setActive(wasActive);
      requestAnimationFrame(() => window.setTimeout(sizeCanvas, 80));
      zenBtn?.focus();
    }
    zenBtn?.addEventListener('click', enterZen);
    zenExit?.addEventListener('click', exitZen);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && zen && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        exitZen();
      }
    });

    const beforeUnload = () => { if (saveTimer) { window.clearTimeout(saveTimer); persist(); } };
    window.addEventListener('pagehide', beforeUnload);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') persist();
    });

    onLang(() => {
      canvas.setAttribute('aria-label', t(active ? 'a11y.canvasActive' : 'a11y.canvas'));
      const label = toggleBtn.querySelector('.tool-label');
      if (label) label.textContent = t(active ? 'doodle.stop' : 'doodle.toggle');
      if (clearBtn && !clearBtn.classList.contains('confirming')) {
        const clearLabel = clearBtn.querySelector('.tool-label');
        if (clearLabel) clearLabel.textContent = t('doodle.clear');
      }
      applyInkUI();
      applyToolUI();
    });
  }

  /* ============================================================
     PROJECTS — filter, flip, modal
     ============================================================ */
  const projectModal = $('#project-modal');
  let currentProjectId = null;
  const openedProjects = new Set();
  const visitedProjects = new Set();

  function renderProject(id) {
    const project = PROJECTS[id];
    if (!project) return;
    const copy = project[lang] || project.id;

    const img = $('#pm-image');
    if (img) {
      img.src = project.image;
      img.alt = `${project.title} — ${copy.tagline}`;
      img.width = project.imageW;
      img.height = project.imageH;
    }
    $('#pm-category').textContent = t(`projects.filter.${project.category}`);
    $('#pm-meta').textContent = `${project.year} · ${t(`projects.filter.${project.category}`)} · ${copy.role}`;
    $('#project-modal-title').textContent = project.title;
    $('#pm-tagline').textContent = copy.tagline;
    $('#pm-background').textContent = copy.background;
    $('#pm-challenge').textContent = copy.challenge;
    $('#pm-solution').textContent = copy.solution;
    $('#pm-result').textContent = copy.result;
    $('#pm-role').textContent = copy.role;
    $('#pm-year').textContent = project.year;

    const stack = $('#pm-stack');
    stack.innerHTML = '';
    project.stack.forEach((tech) => {
      const span = document.createElement('span');
      span.textContent = tech;
      stack.append(span);
    });

    const links = $('#pm-links');
    links.innerHTML = '';
    project.links.forEach((link) => {
      const a = document.createElement('a');
      const isLive = link.type === 'live';
      const isSite = link.type === 'site';
      a.className = `btn-ink btn-ink--small${isLive || isSite ? ' btn-ink--primary' : ''}`;
      a.href = link.href;
      if (!link.href.startsWith('#')) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      const icon = isLive ? '🎮' : isSite ? '✨' : '💻';
      const label = isLive ? t('projects.live') : isSite ? t('projects.viewSite') : t('projects.code');
      a.textContent = `${icon} ${label}`;
      links.append(a);
    });
  }

  function openProject(id) {
    if (!projectModal || !PROJECTS[id]) return;
    if (projectModal.open) projectModal.close();
    renderProject(id);
    projectModal.showModal();
    currentProjectId = id;
    syncScrollLock();
    muffleAudio(true);
    openedProjects.add(id);
    if (openedProjects.size >= 6) unlockAch('caseClosed');
    SoundFX.paper();
  }

  function initProjectModal() {
    if (!projectModal) return;
    $('#project-modal-close')?.addEventListener('click', () => projectModal.close());
    projectModal.addEventListener('click', (e) => {
      if (e.target === projectModal) projectModal.close();
    });
    projectModal.addEventListener('close', () => {
      currentProjectId = null;
      syncScrollLock();
      muffleAudio(false);
    });
    onLang(() => {
      if (currentProjectId && projectModal.open) renderProject(currentProjectId);
    });
  }

  function initBook() {
    const book = $('#book');
    const bookInner = $('#book-inner');
    if (!book || !bookInner) return;
    const pages = $$('.book-page', bookInner);
    function localizeCoverLabels() {
      $$('.project-cover', bookInner).forEach((btn) => {
        const project = PROJECTS[btn.dataset.openProject];
        if (project) btn.setAttribute('aria-label', `${t('projects.detail')} — ${project.title}`);
      });
    }
    localizeCoverLabels();
    onLang(localizeCoverLabels);
    const prevBtn = $('#page-prev');
    const nextBtn = $('#page-next');
    const indicator = $('#page-indicator');
    const filterBar = $('.filter-bar');
    let current = 0;
    let filter = 'all';

    if (indicator) indicator.setAttribute('aria-live', 'polite');

    const visible = () => pages.filter((p) => !p.hidden);

    function render() {
      const list = visible();
      if (!list.length) return;
      current = clamp(current, 0, list.length - 1);

      pages.forEach((page) => {
        if (page.hidden) {
          page.classList.remove('flipped');
          return;
        }
        const idx = list.indexOf(page);
        page.classList.toggle('flipped', idx < current);
        page.style.zIndex = String(idx < current ? idx + 1 : list.length - idx);
      });

      if (indicator) indicator.textContent = `${current + 1} / ${list.length}`;
      if (prevBtn) prevBtn.disabled = current === 0;
      if (nextBtn) nextBtn.disabled = current >= list.length - 1;

      const page = list[current];
      if (page?.dataset.project) {
        visitedProjects.add(page.dataset.project);
        if (visitedProjects.size >= 6) unlockAch('pageTurner');
      }
    }

    function go(delta) {
      const list = visible();
      const next = clamp(current + delta, 0, list.length - 1);
      if (next === current) return;
      current = next;
      SoundFX.paper();
      render();
    }

    prevBtn?.addEventListener('click', () => go(-1));
    nextBtn?.addEventListener('click', () => go(1));

    filterBar?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-filter]');
      if (!chip) return;
      filter = chip.dataset.filter;
      $$('.filter-chip', filterBar).forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      pages.forEach((page) => {
        page.hidden = filter !== 'all' && page.dataset.cat !== filter;
      });
      current = 0;
      render();
      SoundFX.click();
    });

    book.addEventListener('click', (e) => {
      const direct = e.target.closest('[data-open-project]');
      if (direct) {
        e.preventDefault();
        openProject(direct.dataset.openProject);
        return;
      }
      if (e.target.closest('a, button')) return;
      const page = e.target.closest('.book-page');
      if (page?.dataset.project) openProject(page.dataset.project);
    });

    book.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Home') { e.preventDefault(); current = 0; render(); }
      else if (e.key === 'End') { e.preventDefault(); current = visible().length - 1; render(); }
    });

    let touchX = null;
    bookInner.addEventListener('touchstart', (e) => {
      touchX = e.touches[0]?.clientX ?? null;
    }, { passive: true });
    bookInner.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const endX = e.changedTouches[0]?.clientX ?? touchX;
      const dx = endX - touchX;
      touchX = null;
      if (Math.abs(dx) < 55) return;
      go(dx < 0 ? 1 : -1);
    }, { passive: true });

    render();
  }

  /* ============================================================
     GALLERY — drag, lightbox, reset
     ============================================================ */
  function initGallery() {
    const desk = $('#desk');
    if (!desk) return;
    const cards = $$('.draggable', desk);
    function localizeGalleryAlts() {
      cards.forEach((card) => {
        const media = card.querySelector('.polaroid-media');
        const img = media?.querySelector('img');
        const key = media?.dataset.captionKey;
        if (img && key) img.alt = `${t(`${key}.title`)} — ${t(`${key}.sub`)}`;
      });
    }
    localizeGalleryAlts();
    onLang(localizeGalleryAlts);
    const canDrag = () => window.matchMedia('(min-width: 861px)').matches;
    let topZ = 10;
    let suppressClick = false;

    // S5 — typewriter caption (dekoratif; teks SR tetap utuh)
    const typeTargets = $$('.polaroid-cap strong', desk);
    const typeStates = new Map();
    typeTargets.forEach((el) => {
      const figure = el.closest('.polaroid');
      const key = figure?.querySelector('.polaroid-media')?.dataset.captionKey;
      typeStates.set(el, { full: el.textContent.trim(), done: false, timer: null, key });
      el.closest('.polaroid-cap')?.setAttribute('aria-live', 'off');
      if (key && figure) figure.setAttribute('aria-label', `${t(`${key}.title`)} — ${t(`${key}.sub`)}`);
    });

    function typeCaption(el) {
      const state = typeStates.get(el);
      if (!state || state.done) return;
      state.done = true;
      el.dataset.typed = 'true';
      if (reduceMotion || !state.full) {
        el.textContent = state.full;
        return;
      }
      el.textContent = '';
      let i = 0;
      const tick = () => {
        i += 1;
        el.textContent = state.full.slice(0, i);
        if (i < state.full.length) state.timer = window.setTimeout(tick, 30);
        else state.timer = null;
      };
      tick();
    }

    if (reduceMotion) {
      typeTargets.forEach((el) => { el.dataset.typed = 'true'; });
    } else if ('IntersectionObserver' in window) {
      const typeIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          typeCaption(entry.target);
          typeIO.unobserve(entry.target);
        });
      }, { threshold: 0.35 });
      typeTargets.forEach((el) => typeIO.observe(el));
    } else {
      typeTargets.forEach(typeCaption);
    }

    onLang(() => {
      typeTargets.forEach((el) => {
        const state = typeStates.get(el);
        if (!state) return;
        if (state.timer) { window.clearTimeout(state.timer); state.timer = null; }
        state.full = el.textContent.trim();
        state.done = true;
        el.textContent = state.full;
        const figure = el.closest('.polaroid');
        if (state.key && figure) figure.setAttribute('aria-label', `${t(`${state.key}.title`)} — ${t(`${state.key}.sub`)}`);
      });
    });

    const initial = new Map();
    cards.forEach((card) => {
      initial.set(card, {
        x: card.style.getPropertyValue('--x'),
        y: card.style.getPropertyValue('--y'),
        r: card.style.getPropertyValue('--r'),
        z: card.style.getPropertyValue('--z')
      });

      let drag = null;

      card.addEventListener('pointerdown', (e) => {
        if (!canDrag() || e.button > 0 || e.target.closest('a')) return;
        const rect = card.getBoundingClientRect();
        const deskRect = desk.getBoundingClientRect();
        drag = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          lastT: performance.now(),
          origLeft: rect.left - deskRect.left,
          origTop: rect.top - deskRect.top,
          rot: parseFloat(card.style.getPropertyValue('--r')) || parseFloat(getComputedStyle(card).getPropertyValue('--r')) || 0,
          moved: false,
          width: card.offsetWidth,
          height: card.offsetHeight
        };
        try { card.setPointerCapture(e.pointerId); } catch { /* noop */ }
      });

      card.addEventListener('pointermove', (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        if (!drag.moved) {
          drag.moved = true;
          card.classList.add('dragging');
          topZ += 1;
          card.style.setProperty('--z', String(topZ));
        }
        e.preventDefault();
        const maxX = desk.clientWidth - drag.width;
        const maxY = desk.clientHeight - drag.height;
        const left = clamp(drag.origLeft + dx, 0, Math.max(0, maxX));
        const top = clamp(drag.origTop + dy, 0, Math.max(0, maxY));
        card.style.left = `${left}px`;
        card.style.top = `${top}px`;
        const rot = clamp(drag.rot + dx * 0.04, -18, 18);
        card.style.setProperty('--r', `${rot.toFixed(2)}deg`);

        if (!reduceMotion) {
          const now = performance.now();
          const dt = Math.max(8, now - drag.lastT);
          const velocity = Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY) / dt;
          card.style.setProperty('--lift-y', `${clamp(velocity * 24, 0, 36).toFixed(1)}px`);
          card.style.setProperty('--lift-blur', `${clamp(40 + velocity * 30, 40, 80).toFixed(1)}px`);
          drag.lastX = e.clientX;
          drag.lastY = e.clientY;
          drag.lastT = now;
        }
      });

      const endDrag = (e) => {
        if (!drag || (e.pointerId !== undefined && drag.id !== e.pointerId)) return;
        const moved = drag.moved;
        drag = null;
        card.classList.remove('dragging');
        card.style.removeProperty('--lift-y');
        card.style.removeProperty('--lift-blur');
        if (moved) {
          suppressClick = true;
          window.setTimeout(() => { suppressClick = false; }, 80);
          SoundFX.paper();
        }
        try { card.releasePointerCapture(e.pointerId); } catch { /* noop */ }
      };
      card.addEventListener('pointerup', endDrag);
      card.addEventListener('pointercancel', endDrag);

      card.addEventListener('click', (e) => {
        if (suppressClick) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    });

    $('#desk-reset')?.addEventListener('click', () => {
      cards.forEach((card) => {
        const init = initial.get(card);
        card.style.left = '';
        card.style.top = '';
        if (init) {
          card.style.setProperty('--x', init.x);
          card.style.setProperty('--y', init.y);
          card.style.setProperty('--r', init.r);
          card.style.setProperty('--z', init.z);
        }
      });
      showToast(t('gallery.reset'), { icon: '🧹', title: t('toast.info'), ms: 2600 });
      SoundFX.paper();
    });
  }

  /* ============================================================
     LIGHTBOX
     ============================================================ */
  const lightbox = $('#lightbox');
  let lightboxKey = null;

  function openLightbox(src, alt, key) {
    if (!lightbox) return;
    const img = $('#lightbox-image');
    const caption = $('#lightbox-caption');
    if (img) { img.src = src; img.alt = alt || ''; }
    if (key) {
      lightboxKey = key;
      if (caption) caption.textContent = `${t(`${key}.title`)} — ${t(`${key}.sub`)}`;
    } else {
      lightboxKey = null;
      if (caption) caption.textContent = alt || '';
    }
    lightbox.showModal();
    syncScrollLock();
    muffleAudio(true);
    unlockAch('shutter');
    SoundFX.shutter();
  }

  function initLightbox() {
    if (!lightbox) return;
    document.addEventListener('click', (e) => {
      const media = e.target.closest('.polaroid-media');
      if (!media || suppressLightboxClick(e)) return;
      openLightbox(media.dataset.lightbox, media.querySelector('img')?.alt, media.dataset.captionKey);
    });
    $('#lightbox-close')?.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('close', () => { lightboxKey = null; syncScrollLock(); muffleAudio(false); });
    onLang(() => {
      if (lightbox.open && lightboxKey) {
        const caption = $('#lightbox-caption');
        if (caption) caption.textContent = `${t(`${lightboxKey}.title`)} — ${t(`${lightboxKey}.sub`)}`;
      }
    });
  }

  // drag menekan klik media; handler click global tetap berjalan, jadi cek target drag
  function suppressLightboxClick(e) {
    const card = e.target.closest('.draggable');
    return Boolean(card && card.classList.contains('dragging'));
  }

  /* ============================================================
     ENVELOPE + CONTACT FORM
     ============================================================ */
  function initContact() {
    const envelope = $('#envelope');
    const flap = $('#envelope-flap');
    const form = $('#contact-form');
    if (envelope && flap) {
      flap.addEventListener('click', () => {
        const wasClosed = envelope.classList.contains('is-closed');
        const closed = envelope.classList.toggle('is-closed');
        const open = !closed;
        flap.setAttribute('aria-expanded', String(open));
        if (closed && !wasClosed) {
          SoundFX.thud();
          haptic(10);
        } else {
          SoundFX.paper();
        }
      });
    }
    if (!form) return;

    const name = $('#cf-name');
    const email = $('#cf-email');
    const topic = $('#cf-topic');
    const message = $('#cf-message');
    const count = $('#cf-message-count');
    const status = $('#cf-status');
    const submit = $('#cf-submit');
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const setStatus = (text, type = '') => {
      if (!status) return;
      status.textContent = text;
      status.classList.toggle('is-success', type === 'success');
      status.classList.toggle('is-error', type === 'error');
    };
    const mark = (input, invalid) => {
      const field = input.closest('.field');
      field?.classList.toggle('is-invalid', invalid);
      input.setAttribute('aria-invalid', String(invalid));
    };
    const updateCount = () => {
      if (count && message) count.textContent = String(message.value.length);
    };
    const validate = () => {
      let ok = true;
      let first = null;
      if (name.value.trim().length < 2) { mark(name, true); ok = false; first ||= name; } else mark(name, false);
      if (!emailRe.test(email.value.trim())) { mark(email, true); ok = false; first ||= email; } else mark(email, false);
      if (message.value.trim().length < 10) { mark(message, true); ok = false; first ||= message; } else mark(message, false);
      if (!ok) {
        setStatus(t('contact.invalid'), 'error');
        first?.focus();
      }
      return ok;
    };

    [name, email, message].forEach((input) => {
      input.addEventListener('input', () => {
        mark(input, false);
        if (input === message) updateCount();
        if (status?.textContent) setStatus('');
      });
    });
    updateCount();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate()) return;
      if (form.querySelector('[name="_gotcha"]')?.value) {
        form.reset();
        updateCount();
        setStatus(t('contact.success'), 'success');
        return;
      }
      const original = submit?.querySelector('span')?.textContent || t('contact.submit');
      const busy = submit?.querySelector('span');
      if (submit) submit.disabled = true;
      if (busy) busy.textContent = t('contact.sending');
      setStatus('');

      const topicLabel = topic?.selectedOptions?.[0]?.textContent?.trim() || 'Pesan';
      const payload = {
        name: name.value.trim(),
        email: email.value.trim(),
        topic: topic?.value || 'lain',
        message: message.value.trim()
      };

      try {
        if (CONFIG.formEndpoint) {
          const data = new FormData(form);
          data.delete('_gotcha');
          const res = await fetch(CONFIG.formEndpoint, {
            method: 'POST',
            body: data,
            headers: { Accept: 'application/json' }
          });
          if (!res.ok) throw new Error(`Form endpoint: ${res.status}`);
          setStatus(t('contact.success'), 'success');
          form.reset();
          updateCount();
          showToast(t('contact.success'), { icon: '✉️', title: t('toast.info') });
          haptic(12);
        } else {
          const subject = `[Portofolio] ${topicLabel} — ${payload.name}`;
          const body = `Nama: ${payload.name}\nEmail: ${payload.email}\nTopik: ${topicLabel}\n\n${payload.message}`;
          try {
            await navigator.clipboard.writeText(`To: ${CONFIG.contactEmail}\nSubject: ${subject}\n\n${body}`);
            showToast(t('toast.copied'), { icon: '📋', title: t('toast.info') });
          } catch { /* clipboard tidak selalu tersedia */ }
          setStatus(t('contact.fallback'));
          haptic(12);
          window.location.href = `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        }
      } catch (err) {
        console.warn('[contact]', err);
        setStatus(t('contact.error'), 'error');
      } finally {
        if (submit) submit.disabled = false;
        if (busy) busy.textContent = original;
      }
    });

    onLang(() => {
      if (status?.textContent) setStatus('');
      updateCount();
    });
  }

  /* ============================================================
     GUESTBOOK (localStorage / Supabase)
     ============================================================ */
  const GB_KEY = 'guestbook-v1';
  const GB_LAST = 'guestbook-last';
  let guestbookMessages = [];
  let guestbookMode = 'local';
  let guestbookLoaded = false;

  function localMessages() {
    const list = store.getJSON(GB_KEY, []);
    if (!Array.isArray(list)) return [];
    return list
      .filter((m) => m && typeof m.name === 'string' && typeof m.message === 'string')
      .map((m) => ({ id: m.id ?? String(m.ts || Date.now()), name: m.name.slice(0, 40), message: m.message.slice(0, 280), ts: Number(m.ts) || Date.now() }))
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 50);
  }

  async function supabaseList() {
    const url = `${CONFIG.supabaseUrl}/rest/v1/${CONFIG.supabaseTable}?select=id,name,message,created_at&order=created_at.desc&limit=40`;
    const res = await fetch(url, {
      headers: {
        apikey: CONFIG.supabaseKey,
        Authorization: `Bearer ${CONFIG.supabaseKey}`
      }
    });
    if (!res.ok) throw new Error(`Supabase list ${res.status}`);
    const rows = await res.json();
    return rows.map((r) => ({
      id: r.id,
      name: String(r.name || '').slice(0, 40),
      message: String(r.message || '').slice(0, 280),
      ts: Date.parse(r.created_at) || Date.now()
    })).filter((m) => m.name && m.message);
  }

  async function supabaseAdd(name, message) {
    const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${CONFIG.supabaseTable}`, {
      method: 'POST',
      headers: {
        apikey: CONFIG.supabaseKey,
        Authorization: `Bearer ${CONFIG.supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ name, message })
    });
    if (!res.ok) throw new Error(`Supabase insert ${res.status}`);
  }

  function renderGuestbook() {
    const list = $('#guestbook-list');
    const empty = $('#guestbook-empty');
    const badge = $('#gb-storage');
    if (!list) return;
    list.innerHTML = '';

    const sorted = guestbookMessages.slice().sort((a, b) => b.ts - a.ts);
    sorted.forEach((msg, i) => {
      const item = document.createElement('article');
      item.className = 'gb-entry';
      item.style.animationDelay = `${Math.min(i * 40, 200)}ms`;

      const head = document.createElement('div');
      head.className = 'gb-head';

      const avatar = document.createElement('span');
      avatar.className = 'gb-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = (msg.name.trim()[0] || '?').toUpperCase();

      const who = document.createElement('div');
      const nameEl = document.createElement('div');
      nameEl.className = 'gb-name';
      nameEl.textContent = msg.name;
      const timeEl = document.createElement('div');
      timeEl.className = 'gb-time';
      timeEl.textContent = relativeTime(msg.ts);
      who.append(nameEl, timeEl);

      const badgeEl = document.createElement('span');
      badgeEl.className = 'gb-badge';
      badgeEl.textContent = guestbookMode === 'cloud' ? 'cloud' : 'local';
      head.append(avatar, who, badgeEl);

      const text = document.createElement('p');
      text.className = 'gb-text';
      text.textContent = msg.message;

      item.append(head, text);
      list.append(item);
    });

    if (empty) empty.hidden = sorted.length > 0;
    if (badge) badge.textContent = t(guestbookMode === 'cloud' ? 'guestbook.cloud' : 'guestbook.local');
  }

  async function initGuestbook() {
    const badge = $('#gb-storage');
    if (CONFIG.supabaseUrl && CONFIG.supabaseKey) {
      try {
        guestbookMessages = await supabaseList();
        guestbookMode = 'cloud';
      } catch (err) {
        console.warn('[guestbook] cloud gagal, pakai lokal', err);
        guestbookMessages = localMessages();
        guestbookMode = 'local';
      }
    } else {
      guestbookMessages = localMessages();
      guestbookMode = 'local';
    }
    if (badge) badge.textContent = t(guestbookMode === 'cloud' ? 'guestbook.cloud' : 'guestbook.local');
    guestbookLoaded = true;
    renderGuestbook();

    const form = $('#guestbook-form');
    if (!form) return;
    const name = $('#gb-name');
    const message = $('#gb-message');
    const status = $('#gb-status');
    const submit = $('#gb-submit');
    const count = $('#gb-count');

    const setStatus = (text, type = '') => {
      if (!status) return;
      status.textContent = text;
      status.classList.toggle('is-success', type === 'success');
      status.classList.toggle('is-error', type === 'error');
    };
    const updateCount = () => { if (count) count.textContent = String(message.value.length); };
    message.addEventListener('input', () => { updateCount(); if (status.textContent) setStatus(''); });
    updateCount();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameVal = name.value.trim();
      const msgVal = message.value.trim();
      if (nameVal.length < 2 || msgVal.length < 3) {
        setStatus(t('guestbook.invalid'), 'error');
        (nameVal.length < 2 ? name : message).focus();
        return;
      }
      const last = Number(store.get(GB_LAST, 0)) || 0;
      if (Date.now() - last < 12000) {
        setStatus(t('guestbook.wait'), 'error');
        return;
      }
      if (form.querySelector('[name="_gotcha"]')?.value) return;

      const busy = submit?.querySelector('span');
      const original = busy?.textContent;
      if (submit) submit.disabled = true;
      if (busy) busy.textContent = t('guestbook.sending');

      try {
        if (guestbookMode === 'cloud') {
          await supabaseAdd(nameVal, msgVal);
          guestbookMessages = await supabaseList();
        } else {
          const entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: nameVal, message: msgVal, ts: Date.now() };
          guestbookMessages.unshift(entry);
          guestbookMessages = guestbookMessages.slice(0, 50);
          store.setJSON(GB_KEY, guestbookMessages);
        }
        store.set(GB_LAST, String(Date.now()));
        renderGuestbook();
        setStatus(t('guestbook.success'), 'success');
        message.value = '';
        updateCount();
        unlockAch('host');
        haptic(12);
        SoundFX.paper();
      } catch (err) {
        console.warn('[guestbook]', err);
        setStatus(t('guestbook.error'), 'error');
      } finally {
        if (submit) submit.disabled = false;
        if (busy) busy.textContent = original;
      }
    });

    onLang(() => {
      renderGuestbook();
      if (!guestbookLoaded) return;
    });
  }

  /* ============================================================
     ACHIEVEMENT MODAL
     ============================================================ */
  function initAchievements() {
    updateAchCount();
    renderAchList();
    $('#achievements-open')?.addEventListener('click', () => {
      if (!achModal) return;
      renderAchList();
      achModal.showModal();
      syncScrollLock();
      muffleAudio(true);
      SoundFX.paper();
    });
    $('#ach-close')?.addEventListener('click', () => achModal?.close());
    achModal?.addEventListener('click', (e) => {
      if (e.target === achModal) achModal.close();
    });
    achModal?.addEventListener('close', () => { syncScrollLock(); muffleAudio(false); });
    $('#ach-reset')?.addEventListener('click', () => {
      if (!unlocked.size) return;
      if (!window.confirm(t('ach.resetConfirm'))) return;
      unlocked = new Set();
      store.remove(ACH_KEY);
      updateAchCount();
      renderAchList();
      SoundFX.click();
    });
    onLang(renderAchList);
  }

  /* ============================================================
     AUDIO — BGM + SFX toggle
     ============================================================ */
  function initAudio() {
    const dock = $('#audio-dock');
    const fab = $('#audio-fab');
    const panel = $('#audio-panel');
    const audio = $('#bgm');
    const playBtn = $('#bgm-play');
    const icon = $('.bgm-icon');
    const volume = $('#bgm-volume');
    const hapticsBtn = $('#haptics-toggle');
    const hapticsIcon = $('.haptics-icon');

    if (!dock || !audio) return;
    const saved = Number(store.get('bgm-volume', 35));
    audio.volume = clamp(saved, 0, 100) / 100;
    if (volume) volume.value = String(clamp(saved, 0, 100));

    function ensureGraph() {
      if (audioGraph) return audioGraph;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        const ctx = new AudioCtor();
        const source = ctx.createMediaElementSource(audio);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = audioMuffled ? 800 : 20000;
        filter.Q.value = 0.0001;
        const gain = ctx.createGain();
        gain.gain.value = 1;
        source.connect(filter).connect(gain).connect(ctx.destination);
        audioGraph = { ctx, filter, gain };
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return audioGraph;
      } catch (err) {
        console.warn('[audio] graph fallback', err);
        return null;
      }
    }

    function updatePlayUI() {
      const playing = !audio.paused;
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', String(playing));
        playBtn.setAttribute('aria-label', t(playing ? 'audio.pause' : 'audio.play'));
      }
      if (icon) icon.textContent = playing ? '❚❚' : '▶';
      fab?.classList.toggle('is-playing', playing);
    }

    function updateHapticsUI() {
      if (!hapticsBtn) return;
      hapticsBtn.setAttribute('aria-pressed', String(hapticsOn));
      hapticsBtn.setAttribute('aria-label', t(hapticsOn ? 'haptics.on' : 'haptics.off'));
      if (hapticsIcon) hapticsIcon.textContent = hapticsOn ? '📳' : '📴';
    }

    fab?.addEventListener('click', () => {
      const open = panel?.hidden !== false;
      if (panel) panel.hidden = !open;
      dock.classList.toggle('is-open', open);
      fab.setAttribute('aria-expanded', String(open));
      SoundFX.click();
    });

    playBtn?.addEventListener('click', async () => {
      try {
        if (audio.paused) {
          ensureGraph();
          await audio.play();
          if (audioGraph && audioGraph.ctx.state === 'suspended') {
            audioGraph.ctx.resume().catch(() => {});
          }
          unlockAch('ear');
        } else {
          audio.pause();
        }
      } catch (err) {
        console.warn('[audio]', err);
        showToast(t('audio.error'), { icon: '🔇', title: t('toast.info') });
      }
      updatePlayUI();
    });

    audio.addEventListener('play', updatePlayUI);
    audio.addEventListener('pause', updatePlayUI);
    audio.addEventListener('error', () => {
      console.warn('[audio] gagal memuat');
      dock.hidden = true;
    });

    volume?.addEventListener('input', () => {
      const v = clamp(Number(volume.value), 0, 100);
      audio.volume = v / 100;
      store.set('bgm-volume', String(v));
    });

    hapticsBtn?.addEventListener('click', () => {
      hapticsOn = !hapticsOn;
      store.set('prefs-haptics', hapticsOn ? 'on' : 'off');
      updateHapticsUI();
      if (hapticsOn) haptic(12);
      SoundFX.click();
    });

    updatePlayUI();
    updateHapticsUI();
    onLang(() => {
      updatePlayUI();
      updateHapticsUI();
    });
  }

  /* ============================================================
     EASTER EGG — TINTA
     ============================================================ */
  function initEasterEgg() {
    const palettes = [
      { accent: '#b23a0c', accent2: '#9a3412', highlight: '#facc15' },
      { accent: '#4338ca', accent2: '#3730a3', highlight: '#a5f3fc' },
      { accent: '#047857', accent2: '#065f46', highlight: '#fde68a' },
      { accent: '#be123c', accent2: '#9f1239', highlight: '#fbcfe8' },
      { accent: '#7e22ce', accent2: '#6b21a8', highlight: '#bbf7d0' }
    ];
    let buffer = '';

    function applyPalette() {
      const current = cssVar('--accent');
      let palette = palettes[0];
      for (let i = 0; i < 8; i++) {
        palette = palettes[Math.floor(Math.random() * palettes.length)];
        if (palette.accent.toLowerCase() !== current.toLowerCase()) break;
      }
      root.style.setProperty('--accent', palette.accent);
      root.style.setProperty('--accent-2', palette.accent2);
      root.style.setProperty('--highlight', palette.highlight);
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='18' height='7' viewBox='0 0 18 7'><path d='M0 3.5 Q4.5 .5 9 3.5 T18 3.5' fill='none' stroke='${palette.accent}' stroke-width='1.7' stroke-linecap='round'/></svg>`;
      root.style.setProperty('--wave', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
      showToast(t('toast.ink'), { icon: '🎨', title: 'TINTA' });
      unlockAch('tinta');
      SoundFX.paper();
    }

    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length !== 1) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-12);
      if (buffer.endsWith('tinta')) {
        buffer = '';
        applyPalette();
      }
    });
  }

  /* ============================================================
     GITHUB API
     ============================================================ */
  const GH_CACHE = 'gh-repos-v2';

  function applyGitHub(repos) {
    const countEl = $('#gh-repo-count');
    if (countEl && repos.length) countEl.textContent = `${repos.length}`;

    const lookup = new Map(repos.map((r) => [String(r.name).toLowerCase(), r]));
    $$('.gh-stat[data-repo]').forEach((el) => {
      const repo = lookup.get(el.dataset.repo.toLowerCase());
      const text = el.querySelector('.gh-text');
      if (!repo || !text) {
        el.classList.add('is-empty');
        return;
      }
      let line = repoUpdated(repo.pushed || repo.updated);
      if (repo.stars > 0) line += ` · ${tpl('gh.stars', { n: repo.stars })}`;
      text.textContent = line;
    });
  }

  async function initGitHub() {
    if (!$$('.gh-stat[data-repo]').length) return;
    try {
      let cache = store.getJSON(GH_CACHE, null);
      if (!cache || !Array.isArray(cache.items) || Date.now() - cache.ts > 30 * 60 * 1000) {
        const res = await fetch(`https://api.github.com/users/${CONFIG.githubUser}/repos?per_page=100&sort=updated`, {
          headers: { Accept: 'application/vnd.github+json' }
        });
        if (!res.ok) throw new Error(`GitHub ${res.status}`);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error('GitHub: unexpected payload');
        cache = {
          ts: Date.now(),
          items: data.map((r) => ({
            name: r.name,
            stars: r.stargazers_count,
            pushed: r.pushed_at,
            updated: r.updated_at,
            description: r.description
          }))
        };
        store.setJSON(GH_CACHE, cache);
      }
      applyGitHub(cache.items);
    } catch (err) {
      console.warn('[github]', err);
      $$('.gh-stat[data-repo]').forEach((el) => el.classList.add('is-empty'));
    }
    onLang(() => {
      const cache = store.getJSON(GH_CACHE, null);
      if (cache?.items) applyGitHub(cache.items);
    });
  }

  /* ============================================================
     PWA
     ============================================================ */
  function initPWA() {
    const installBtn = $('#install-app');
    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.hidden = false;
    });

    installBtn?.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch { /* noop */ }
      deferredPrompt = null;
      installBtn.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
      if (installBtn) installBtn.hidden = true;
      unlockAch('install');
      showToast(t('footer.install'), { icon: '📲', title: t('toast.info') });
    });

    if (window.matchMedia('(display-mode: standalone)').matches) {
      if (installBtn) installBtn.hidden = true;
    }

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js', { scope: './' }).catch((err) => {
          console.warn('[sw]', err.message);
        });
      });
    }
  }

  /* ============================================================
     MISC
     ============================================================ */
  function initMisc() {
    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());

    window.addEventListener('offline', () => showToast(t('toast.offline'), { icon: '📴', title: t('toast.info') }));
    window.addEventListener('online', () => showToast(t('toast.online'), { icon: '🌐', title: t('toast.info') }));

    // S7 — grid adaptif waktu lokal (redup 18:00–06:00)
    const hour = new Date().getHours();
    docBody.dataset.grid = (hour < 6 || hour >= 18) ? 'night' : 'day';

    // M4 — auto-hide toolbar/audio/nav setelah 5 detik idle
    let idleTimer = null;
    const resetIdle = () => {
      docBody.classList.remove('is-idle');
      window.clearTimeout(idleTimer);
      if (reduceMotion) return;
      idleTimer = window.setTimeout(() => {
        if (document.querySelector('dialog[open]')) return;
        if (docBody.classList.contains('zen-mode')) return;
        docBody.classList.add('is-idle');
      }, 5000);
    };
    ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'scroll', 'focusin'].forEach((evt) => {
      document.addEventListener(evt, resetIdle, { passive: true });
    });
    resetIdle();

    // Preferensi sistem hanya dipakai jika pengguna belum memilih tema.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (e) => {
      if (!store.get('theme')) applyTheme(e.matches, { persist: false });
    };
    if (mq.addEventListener) mq.addEventListener('change', onScheme);

    // Link yang dibuka di tab baru: pastikan rel aman.
    $$('a[target="_blank"]').forEach((a) => {
      if (!a.rel.includes('noopener')) a.rel += ' noopener';
    });

    // Cegah flicker tooltip saat print.
    window.addEventListener('beforeprint', () => {
      $('#skill-tip')?.classList.remove('show');
      docBody.classList.remove('is-idle');
    });
  }

  /* ============================================================
     INIT
     ============================================================ */
  const safe = (name, fn) => {
    try { fn(); } catch (err) { console.error(`[init:${name}]`, err); }
  };

  function init() {
    applyLang(lang);
    safe('loader', initLoader);
    safe('theme', initTheme);
    safe('nav', initNav);
    safe('scroll', initScroll);
    safe('reveal', initReveal);
    safe('parallax', initParallax);
    safe('sound', initSoundToggle);
    safe('achievements', initAchievements);
    safe('skills', initSkills);
    safe('doodle', initDoodle);
    safe('book', initBook);
    safe('project-modal', initProjectModal);
    safe('gallery', initGallery);
    safe('lightbox', initLightbox);
    safe('contact', initContact);
    safe('guestbook', initGuestbook);
    safe('audio', initAudio);
    safe('easter-egg', initEasterEgg);
    safe('github', initGitHub);
    safe('pwa', initPWA);
    safe('misc', initMisc);

    if (langBtn) {
      langBtn.addEventListener('click', () => {
        const next = lang === 'id' ? 'en' : 'id';
        applyLang(next);
        if (next === 'en') unlockAch('polyglot');
        SoundFX.click();
      });
    }
  }

  function initSoundToggle() {
    const btn = $('#sound-toggle');
    if (!btn) return;
    const update = () => {
      const on = SoundFX.isOn();
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', t(on ? 'sound.on' : 'sound.off'));
      const icon = btn.querySelector('.sfx-icon');
      if (icon) icon.textContent = on ? '🔊' : '🔇';
    };
    btn.addEventListener('click', () => {
      SoundFX.toggle();
      update();
      if (SoundFX.isOn()) unlockAch('ear');
    });
    update();
    onLang(update);
  }

  init();
})();
