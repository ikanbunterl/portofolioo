/**
 * script.js — Bengkel Irkham v3.1 (Developer Workspace)
 * Vanilla JS • No Libraries • Flat DOM Logic
 */

// 1. STATE & UTILS
const state = {
  lang: localStorage.getItem('lang') || 'id',
  theme: localStorage.getItem('theme') || 'dark',
  motion: localStorage.getItem('motion') || 'full',
  filter: 'all',
  techFilter: null,
  galleryFilter: 'all',
  xray: false,
  cmdIndex: -1
};

const THEMES = ['dark', 'light', 'monokai', 'teal'];
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

function getImgBg(src, color, isMeta = false) {
  if (!src) return isMeta 
    ? 'linear-gradient(135deg, rgba(245, 182, 66, 0.3), rgba(45, 212, 191, 0.3))' 
    : `linear-gradient(135deg, ${color}40, ${color}20)`;
  return `url('assets/foto-${src}')`;
}

function showToast(msg, type = 'info') {
  const container = $('#toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 250);
  }, 2500);
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => showToast('Email disalin ke clipboard', 'success'));
}

// 2. I18N & THEME
const i18nHelper = {
  get(path) {
    const keys = path.split('.');
    let val = i18n[state.lang];
    for (const k of keys) val = val?.[k];
    return val ?? path;
  },
  update() {
    $$('[data-i18n]').forEach(el => {
      const text = this.get(el.dataset.i18n);
      if (text && text !== el.dataset.i18n) el.textContent = text;
    });
    $$('[data-i18n-placeholder]').forEach(el => {
      const text = this.get(el.dataset.i18nPlaceholder);
      if (text) el.placeholder = text;
    });
    document.documentElement.setAttribute('lang', state.lang);
    $('#status-lang').textContent = state.lang.toUpperCase();
  }
};

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('theme', state.theme);
  showToast(`Tema diganti: ${state.theme}`, 'info');
}

function toggleTheme() {
  const idx = THEMES.indexOf(state.theme);
  state.theme = THEMES[(idx + 1) % THEMES.length];
  applyTheme();
}

// 3. SCROLL SPY & PROGRESS
function initScrollSpy() {
  const sections = $$('section[id]');
  const navLinks = $$('.nav-link');
  const dockItems = $$('.dock-item');
  const progressBar = $('.nav-progress');
  const statusScroll = $('#status-scroll');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(l => l.classList.toggle('active', l.dataset.target === id));
        dockItems.forEach(d => d.classList.toggle('active', d.getAttribute('href') === `#${id}`));
      }
    });
  }, { threshold: 0.3, rootMargin: '-10% 0px -60% 0px' });

  sections.forEach(s => observer.observe(s));

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    
    if (progressBar) progressBar.style.setProperty('--scroll', `${scrollPercent}%`);
    if (statusScroll) statusScroll.textContent = `${Math.round(scrollPercent)}%`;
  }, { passive: true });
}

// 4. MINI TERMINAL
function initTerminal() {
  const input = $('#terminal-input');
  const output = $('#terminal-output');
  if (!input || !output) return;

  const commands = {
    help: () => "Perintah: help, whoami, projects, skills, cv, clear",
    whoami: () => "Irkham Daffa Fahrezi. Siswa SMK. Web & Game Developer.",
    projects: () => projects.map(p => `- ${p.title} (${p.category})`).join('\n'),
    skills: () => skills.map(s => `- ${s.name}: ${s.value}%`).join('\n'),
    cv: () => { window.open('cv.html', '_blank'); return "Membuka CV..."; },
    clear: () => { output.innerHTML = ''; return null; }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const cmd = input.value.trim().toLowerCase();
      if (!cmd) return;
      
      const cmdLine = document.createElement('div');
      cmdLine.className = 't-cmd';
      cmdLine.textContent = `$ ${cmd}`;
      output.appendChild(cmdLine);

      const res = commands[cmd] ? commands[cmd]() : `Perintah tidak ditemukan: ${cmd}. Ketik 'help'.`;
      if (res !== null) {
        const outLine = document.createElement('div');
        outLine.className = 't-out';
        outLine.textContent = res;
        output.appendChild(outLine);
      }
      input.value = '';
      output.scrollTop = output.scrollHeight;
    }
  });
}

// 5. COMMAND PALETTE
function initCommandPalette() {
  const dialog = $('#command-palette');
  const input = $('#cmd-input');
  const list = $('#cmd-list');
  if (!dialog || !input || !list) return;

  const items = [
    { label: 'Lompat ke: Tentang', action: () => $('#act-about').scrollIntoView({behavior: 'smooth'}) },
    { label: 'Lompat ke: Karya', action: () => $('#act-1').scrollIntoView({behavior: 'smooth'}) },
    { label: 'Lompat ke: Skill', action: () => $('#act-2').scrollIntoView({behavior: 'smooth'}) },
    { label: 'Lompat ke: Galeri', action: () => $('#act-3').scrollIntoView({behavior: 'smooth'}) },
    { label: 'Lompat ke: Kontak', action: () => $('#act-5').scrollIntoView({behavior: 'smooth'}) },
    { label: 'Buka CV', action: () => window.open('cv.html', '_blank') },
    { label: 'Salin Email', action: () => copyToClipboard('email@irkhamdaffa74.com') },
    { label: 'Ganti Tema', action: toggleTheme },
    { label: 'Ganti Bahasa', action: () => { state.lang = state.lang === 'id' ? 'en' : 'id'; localStorage.setItem('lang', state.lang); i18nHelper.update(); renderAll(); } }
  ];
  projects.forEach(p => items.push({ label: `Proyek: ${p.title}`, action: () => openProjectDialog(p.id) }));

  function renderList(filter = '') {
    const filtered = items.filter(i => i.label.toLowerCase().includes(filter.toLowerCase()));
    state.cmdIndex = -1;
    list.innerHTML = filtered.map((item, i) => `
      <div class="cmd-item" data-idx="${i}">
        <span>${item.label}</span>
      </div>
    `).join('');
    
    $$('.cmd-item', list).forEach((el, i) => {
      el.addEventListener('click', () => {
        filtered[i].action();
        dialog.close();
      });
    });
    return filtered;
  }

  let currentFiltered = renderList();

  input.addEventListener('input', (e) => { currentFiltered = renderList(e.target.value); });
  
  input.addEventListener('keydown', (e) => {
    const els = $$('.cmd-item', list);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.cmdIndex = (state.cmdIndex + 1) % els.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.cmdIndex = (state.cmdIndex - 1 + els.length) % els.length;
    } else if (e.key === 'Enter' && state.cmdIndex > -1) {
      e.preventDefault();
      currentFiltered[state.cmdIndex].action();
      dialog.close();
    }
    els.forEach((el, i) => el.classList.toggle('selected', i === state.cmdIndex));
  });

  $('#cmd-toggle').addEventListener('click', () => {
    dialog.showModal();
    input.value = '';
    renderList();
    setTimeout(() => input.focus(), 50);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      $('#cmd-toggle').click();
    }
  });
}

// 6. X-RAY & STATUS BAR
function initXRay() {
  const btn = $('#xray-toggle');
  const status = $('#xray-status');
  if (!btn) return;

  btn.addEventListener('click', () => {
    state.xray = !state.xray;
    document.body.classList.toggle('xray-mode', state.xray);
    btn.classList.toggle('xray-on', state.xray);
    if (status) {
      status.textContent = `X-Ray: ${state.xray ? 'ON' : 'OFF'}`;
      status.classList.toggle('on', state.xray);
    }
  });
}

// 7. RENDER FUNCTIONS
function renderProjects() {
  const grid = $('#project-grid');
  if (!grid) return;
  
  grid.innerHTML = projects.map(p => `
    <article class="project-card" data-category="${p.category}" data-id="${p.id}">
      <div class="project-img ${!p.img ? 'placeholder' : ''}" style="background-image: ${getImgBg(p.img, p.color, p.isMeta)}">
        ${!p.img ? `<span class="placeholder-badge">Preview Coming Soon</span><span class="placeholder-quote">"Kutipan hari ini..."</span>` : ''}
      </div>
      <div class="project-meta"><span>${p.category.toUpperCase()}</span><span>${p.year}</span></div>
      <h3 class="project-title">${p.title}</h3>
      <p class="project-desc">${p.desc[state.lang]}</p>
      <div class="project-tech">${p.tech.map(t => `<span class="tech-tag" data-tech="${t}">${t}</span>`).join('')}</div>
      <div class="project-links">
        ${p.link && p.link !== '#' ? `<a href="${p.link}" target="_blank" rel="noopener" onclick="event.stopPropagation()">GitHub</a>` : ''}
        ${p.demo ? `<a href="${p.demo}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Live Demo</a>` : ''}
      </div>
    </article>
  `).join('');

  $$('.project-card', grid).forEach(card => {
    card.addEventListener('click', () => openProjectDialog(card.dataset.id));
  });

  $$('.tech-tag', grid).forEach(tag => {
    tag.addEventListener('click', (e) => {
      e.stopPropagation();
      state.techFilter = tag.dataset.tech;
      applyProjectFilter();
      showToast(`Filter teknologi: ${state.techFilter}`, 'info');
    });
  });

  applyProjectFilter();
}

function applyProjectFilter() {
  $$('.filter-btn[data-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === state.filter);
  });

  const techReset = $('#tech-reset');
  if (state.techFilter) {
    if (!techReset) {
      const group = $('#filter-tech');
      if (group) {
        group.innerHTML = `<span class="filter-tag" style="background:var(--accent);color:#000">${state.techFilter}</span> <button class="filter-btn filter-reset" id="tech-reset">✕ Hapus</button>`;
        $('#tech-reset').addEventListener('click', () => { state.techFilter = null; applyProjectFilter(); });
      }
    }
  } else if (techReset) {
    $('#filter-tech').innerHTML = '';
  }

  $$('.project-card').forEach(card => {
    const matchCat = state.filter === 'all' || card.dataset.category === state.filter;
    const matchTech = !state.techFilter || card.querySelector(`.tech-tag[data-tech="${state.techFilter}"]`);
    card.style.display = (matchCat && matchTech) ? '' : 'none';
  });
}

function renderSkills() {
  const coreGrid = $('#core-stack');
  const sandboxGrid = $('#sandbox');
  if (!coreGrid || !sandboxGrid) return;

  const coreSkills = skills.filter(s => !['Ruby', 'PHP', 'Java', 'Godot', 'Lua'].includes(s.name));
  const sandboxSkills = [
    { name: 'Ruby', note: 'Eksplorasi sintaks elegan.' },
    { name: 'PHP', note: 'Backend dasar & form handling.' },
    { name: 'Java', note: 'OOP & struktur ketat.' },
    { name: 'Godot', note: 'Game engine 2D/3D ringan.' },
    { name: 'Lua', note: 'Scripting cepat & embeddable.' }
  ];

  coreGrid.innerHTML = coreSkills.map(s => `
    <div class="tool-card" data-skill="${s.name}">
      <div class="tool-header">
        <span class="tool-name">${s.name}</span>
        <span class="tool-value">${s.value}%</span>
      </div>
      <div class="tool-gauge"><div class="tool-gauge-fill" style="width: ${s.value}%"></div></div>
      <p class="tool-note">${s.note[state.lang]}</p>
      <div class="tool-projects">Proyek terkait: ${projects.filter(p => p.tech.includes(s.name)).map(p => p.title).join(', ') || '-'}</div>
    </div>
  `).join('');

  sandboxGrid.innerHTML = sandboxSkills.map(s => `
    <div class="sandbox-card">
      <strong>${s.name}</strong>
      <span>${s.note}</span>
    </div>
  `).join('');
}

function renderGallery() {
  const grid = $('#gallery-grid');
  if (!grid) return;
  
  $$('.filter-btn', $('#gallery-filters')).forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === state.galleryFilter);
  });

  grid.innerHTML = gallery.map(g => {
    const match = state.galleryFilter === 'all' || g.role === state.galleryFilter;
    return match ? `
      <div class="gallery-item" data-id="${g.id}">
        <div class="gallery-img" style="background-image: ${getImgBg(g.img, g.color)}"></div>
        <div class="gallery-caption">
          <span class="gallery-role">${g.role === 'fieldNote' ? i18nHelper.get('gallery.fieldNote') : i18nHelper.get('gallery.prototype')}</span>
          ${g.caption[state.lang]}
        </div>
      </div>
    ` : '';
  }).join('');

  $$('.gallery-item', grid).forEach(item => {
    item.addEventListener('click', () => openLightbox(item.dataset.id));
  });
}

function renderJourney() {
  const list = $('#git-log');
  if (!list) return;
  
  list.innerHTML = journey.map(j => `
    <div class="commit">
      <div class="commit-hash">${Math.random().toString(16).substr(2, 7)}</div>
      <h3><span>${j.chapter}.</span> ${j.title[state.lang]}</h3>
      <p>${j.content[state.lang]}</p>
    </div>
  `).join('');
}

function renderAll() {
  renderProjects();
  renderSkills();
  renderGallery();
  renderJourney();
}

// 8. DIALOG & LIGHTBOX
function openProjectDialog(id) {
  const p = projects.find(x => x.id === id);
  if (!p) return;
  
  const dialog = $('#project-dialog');
  if (!dialog) return;

  $('#dialog-title').textContent = p.title;
  $('#dialog-desc').textContent = p.desc[state.lang];
  $('#dialog-meta').textContent = `${p.category.toUpperCase()} • ${p.year}`;
  $('#dialog-img').style.backgroundImage = getImgBg(p.img, p.color, p.isMeta);
  $('#dialog-tech').innerHTML = p.tech.map(t => `<span class="tech-tag">${t}</span>`).join('');
  
  const setCase = (elId, dataKey) => {
    const el = $(`#${elId}`);
    const block = el?.parentElement;
    if (el && block) {
      el.textContent = p[dataKey]?.[state.lang] || '';
      block.style.display = p[dataKey] ? '' : 'none';
    }
  };
  setCase('dialog-challenge', 'challenge');
  setCase('dialog-solution', 'solution');
  setCase('dialog-result', 'result');

  const linkEl = $('#dialog-link');
  const demoEl = $('#dialog-demo');
  if (linkEl) {
    linkEl.href = p.link || '#';
    linkEl.style.display = (p.link && p.link !== '#') ? 'inline-flex' : 'none';
  }
  if (demoEl) {
    demoEl.href = p.demo || '#';
    demoEl.style.display = p.demo ? 'inline-flex' : 'none';
  }

  const relatedWrap = $('#dialog-related');
  const related = (p.related || []).map(rid => projects.find(x => x.id === rid)).filter(Boolean);
  if (related.length && relatedWrap) {
    relatedWrap.innerHTML = related.map(r => `<button class="related-btn" data-id="${r.id}">${r.title}</button>`).join('');
    $$('.related-btn', relatedWrap).forEach(btn => {
      btn.addEventListener('click', () => openProjectDialog(btn.dataset.id));
    });
    relatedWrap.style.display = 'flex';
  } else if (relatedWrap) {
    relatedWrap.style.display = 'none';
  }

  dialog.showModal();
}

$('#project-dialog')?.querySelector('.dialog-close')?.addEventListener('click', () => $('#project-dialog').close());

let currentLightboxId = null;
function openLightbox(id) {
  const g = gallery.find(x => x.id === id);
  if (!g) return;
  currentLightboxId = id;
  
  const lb = $('#lightbox');
  if (!lb) return;
  
  $('#lightbox-img').style.backgroundImage = getImgBg(g.img, g.color);
  $('#lightbox-caption').textContent = g.caption[state.lang];
  
  const caseBtn = $('#lightbox-case-btn');
  if (g.projectLink && caseBtn) {
    caseBtn.style.display = 'inline-block';
    caseBtn.onclick = () => {
      closeLightbox();
      openProjectDialog(g.projectLink);
    };
  } else if (caseBtn) {
    caseBtn.style.display = 'none';
  }

  lb.classList.add('active');
  lb.setAttribute('aria-hidden', 'false');
}

function closeLightbox() {
  const lb = $('#lightbox');
  if (lb) {
    lb.classList.remove('active');
    lb.setAttribute('aria-hidden', 'true');
  }
  currentLightboxId = null;
}

function navigateLightbox(dir) {
  if (!currentLightboxId) return;
  const visibleGallery = gallery.filter(g => state.galleryFilter === 'all' || g.role === state.galleryFilter);
  const idx = visibleGallery.findIndex(g => g.id === currentLightboxId);
  const nextIdx = (idx + dir + visibleGallery.length) % visibleGallery.length;
  openLightbox(visibleGallery[nextIdx].id);
}

$('#lightbox')?.querySelector('.lightbox-close')?.addEventListener('click', closeLightbox);
$('#lightbox')?.querySelector('.lightbox-prev')?.addEventListener('click', () => navigateLightbox(-1));
$('#lightbox')?.querySelector('.lightbox-next')?.addEventListener('click', () => navigateLightbox(1));
$('#lightbox')?.addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });

document.addEventListener('keydown', (e) => {
  const lb = $('#lightbox');
  if (lb && lb.classList.contains('active')) {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigateLightbox(-1);
    if (e.key === 'ArrowRight') navigateLightbox(1);
  }
});

// 9. CONTACT FORM
function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;

  // Chips
  $$('.chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const msg = $('#message');
      const templates = {
        web: 'Halo Irkham, saya tertarik dengan jasa pengembangan web/game Anda...',
        kolab: 'Halo Irkham, saya ingin mengajak kolaborasi untuk proyek...',
        sapa: 'Halo Irkham, sekadar menyapa dan melihat portofolio Anda...'
      };
      if (msg && templates[btn.dataset.template]) {
        msg.value = templates[btn.dataset.template];
        msg.dispatchEvent(new Event('input'));
      }
    });
  });

  // Auto-save & Char counter
  const msgInput = $('#message');
  const counter = $('#char-counter');
  const nameInput = $('#name');
  const emailInput = $('#email');

  const draft = JSON.parse(sessionStorage.getItem('contact-draft') || '{}');
  if (draft.name) nameInput.value = draft.name;
  if (draft.email) emailInput.value = draft.email;
  if (draft.message) {
    msgInput.value = draft.message;
    showToast('Draf pesan dipulihkan', 'info');
  }

  const updateDraft = () => {
    sessionStorage.setItem('contact-draft', JSON.stringify({
      name: nameInput.value, email: emailInput.value, message: msgInput.value
    }));
    if (counter) {
      const len = msgInput.value.length;
      counter.textContent = `${len} / min 10 karakter`;
      counter.classList.toggle('ok', len >= 10);
    }
  };

  [nameInput, emailInput, msgInput].forEach(el => el.addEventListener('input', updateDraft));
  updateDraft();

  // Copy Email
  $('#copy-email-btn')?.addEventListener('click', () => copyToClipboard('email@irkhamdaffa74.com'));

  // Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const btn = form.querySelector('.btn-submit');
    const status = $('#form-status');
    if (btn) {
      btn.disabled = true;
      btn.querySelector('span').textContent = 'Mengirim...';
    }

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      });
      
      if (res.ok) {
        status.textContent = 'Pesan terkirim! Saya akan balas dalam 1-2 hari kerja.';
        status.className = 'form-status visible success';
        form.reset();
        sessionStorage.removeItem('contact-draft');
        updateDraft();
        showToast('Pesan berhasil dikirim', 'success');
      } else {
        throw new Error('Formspree error');
      }
    } catch {
      status.textContent = 'Gagal mengirim. Coba lagi atau email langsung.';
      status.className = 'form-status visible error';
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.querySelector('span').textContent = 'Kirim pesawat kertas';
      }
      setTimeout(() => status.classList.remove('visible'), 5000);
    }
  });
}

function validateForm() {
  const form = $('#contact-form');
  let valid = true;
  $$('input, textarea', form).forEach(input => {
    if (!validateField(input)) valid = false;
  });
  return valid;
}

function validateField(input) {
  const val = input.value.trim();
  const errEl = $(`#${input.name}-error`);
  let msg = '';

  if (input.name === 'name' && !val) msg = 'Nama wajib diisi.';
  if (input.name === 'email') {
    if (!val) msg = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) msg = 'Format email tidak valid.';
  }
  if (input.name === 'message') {
    if (!val) msg = 'Pesan wajib diisi.';
    else if (val.length < 10) msg = 'Pesan minimal 10 karakter.';
  }

  input.classList.toggle('invalid', !!msg);
  if (errEl) {
    errEl.textContent = msg;
    errEl.classList.toggle('visible', !!msg);
  }
  return !msg;
}

// 10. FILTERS & CONTROLS
function initFilters() {
  $$('.filter-btn[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.closest('#filter-category')) {
        state.filter = btn.dataset.filter;
      } else if (btn.closest('#gallery-filters')) {
        state.galleryFilter = btn.dataset.filter;
        renderGallery();
      }
      applyProjectFilter();
    });
  });
}

function initControls() {
  const root = document.documentElement;
  root.setAttribute('data-theme', state.theme);
  root.setAttribute('data-motion', state.motion);

  $('#lang-toggle')?.addEventListener('click', () => {
    state.lang = state.lang === 'id' ? 'en' : 'id';
    localStorage.setItem('lang', state.lang);
    i18nHelper.update();
    renderAll();
    showToast(`Bahasa diganti: ${state.lang.toUpperCase()}`, 'info');
  });

  $('#theme-toggle')?.addEventListener('click', toggleTheme);

  $('#motion-toggle')?.addEventListener('click', () => {
    state.motion = state.motion === 'full' ? 'reduced' : 'full';
    localStorage.setItem('motion', state.motion);
    root.setAttribute('data-motion', state.motion);
  });
}

// 11. INIT
document.addEventListener('DOMContentLoaded', () => {
  initControls();
  i18nHelper.update();
  renderAll();
  initFilters();
  initScrollSpy();
  initTerminal();
  initCommandPalette();
  initXRay();
  initContactForm();
  
  // Update status bar projects count
  const statusProj = $('#status-projects');
  if (statusProj) statusProj.textContent = `${projects.length} projects`;
});