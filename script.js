document.addEventListener('DOMContentLoaded', () => {
// =====================================================
// Helper: debounce
// =====================================================
const debounce = (fn, delay = 200) => {
let timer;
return (...args) => {
clearTimeout(timer);
timer = setTimeout(() => fn(...args), delay);
};
};

// =====================================================
// Sound FX tipis-tipis
// Tidak butuh file audio eksternal
// =====================================================
const SoundFX = (() => {
let audioCtx = null;
let noiseBuffer = null;
let lastChalk = 0;
// Kalau mau matikan suara:
 // localStorage.setItem('sound-fx', 'off')
 let enabled = localStorage.getItem('sound-fx') !== 'off';
 const getCtx = () => {
   try {
     if (!audioCtx) {
       const AC = window.AudioContext || window.webkitAudioContext;
       if (!AC) return null;
       audioCtx = new AC();
     }
     if (audioCtx.state === 'suspended') {
       audioCtx.resume().catch(() => {});
     }
     return audioCtx;
   } catch (err) {
     return null;
   }
 };
 const createNoise = (ctx) => {
   if (noiseBuffer) return noiseBuffer;
   const bufferSize = Math.floor(ctx.sampleRate * 0.2);
   noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
   const data = noiseBuffer.getChannelData(0);
   for (let i = 0; i < bufferSize; i++) {
     data[i] = Math.random() * 2 - 1;
   }
   return noiseBuffer;
 };
 const playClick = () => {
   if (!enabled) return;
   const ctx = getCtx();
   if (!ctx) return;
   const t = ctx.currentTime;
   const osc = ctx.createOscillator();
   const gain = ctx.createGain();
   osc.type = 'triangle';
   osc.frequency.setValueAtTime(760, t);
   gain.gain.setValueAtTime(0.016, t);
   gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
   osc.connect(gain);
   gain.connect(ctx.destination);
   osc.start(t);
   osc.stop(t + 0.055);
 };
 const playChalk = (velocity = 0) => {
   if (!enabled) return;
   const now = performance.now();
   if (now - lastChalk < 50) return;
   lastChalk = now;
   const ctx = getCtx();
   if (!ctx) return;
   const t = ctx.currentTime;
   const source = ctx.createBufferSource();
   source.buffer = createNoise(ctx);
   const filter = ctx.createBiquadFilter();
   filter.type = 'bandpass';
   filter.frequency.setValueAtTime(1100 + Math.random() * 1400, t);
   filter.Q.value = 0.75;
   const gain = ctx.createGain();
   const strength = Math.min(1, velocity / 120);
   const volume = 0.003 + strength * 0.012;
   gain.gain.setValueAtTime(volume, t);
   gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
   source.connect(filter);
   filter.connect(gain);
   gain.connect(ctx.destination);
   source.start(t);
   source.stop(t + 0.05);
 };
 // ✨ BARU: suara "kertas dibalik + pop" buat galeri polaroid
 const playPaper = () => {
   if (!enabled) return;
   const ctx = getCtx();
   if (!ctx) return;
   const t = ctx.currentTime;

   // Krss... (noise kertas)
   const source = ctx.createBufferSource();
   source.buffer = createNoise(ctx);
   const filter = ctx.createBiquadFilter();
   filter.type = 'highpass';
   filter.frequency.setValueAtTime(500, t);
   filter.frequency.exponentialRampToValueAtTime(2600, t + 0.12);
   const gain = ctx.createGain();
   gain.gain.setValueAtTime(0.02, t);
   gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
   source.connect(filter);
   filter.connect(gain);
   gain.connect(ctx.destination);
   source.start(t);
   source.stop(t + 0.16);

   // Pop! (letupan kecil)
   const osc = ctx.createOscillator();
   const oscGain = ctx.createGain();
   osc.type = 'sine';
   osc.frequency.setValueAtTime(340, t);
   osc.frequency.exponentialRampToValueAtTime(90, t + 0.09);
   oscGain.gain.setValueAtTime(0.035, t);
   oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
   osc.connect(oscGain);
   oscGain.connect(ctx.destination);
   osc.start(t);
   osc.stop(t + 0.11);
 };
 const unlock = () => getCtx();
 return {
   playClick,
   playChalk,
   playPaper,
   unlock,
 };
})();

// Unlock audio setelah interaksi pertama user
document.addEventListener('pointerdown', SoundFX.unlock, {
once: true,
passive: true,
});

// =====================================================
// Cinematic Loader
// =====================================================
const loader = document.getElementById('loader');
if (loader) {
setTimeout(() => {
loader.classList.add('fade-out');
document.body.style.overflow = '';
}, 5000);
setTimeout(() => {
  loader.remove();
}, 5500);
}

// =====================================================
// Mobile Menu + Backdrop
// =====================================================
const navMenu = document.getElementById('nav-menu');
const navToggle = document.getElementById('nav-toggle');
const navClose = document.getElementById('nav-close');
const navBackdrop = document.getElementById('nav-backdrop');
const openMenu = () => {
navMenu?.classList.add('active');
navBackdrop?.classList.add('active');
document.body.style.overflow = 'hidden';
navToggle?.setAttribute('aria-expanded', 'true');
};
const closeMenu = () => {
navMenu?.classList.remove('active');
navBackdrop?.classList.remove('active');
const doodleActive = document
  .getElementById('doodle-canvas')
  ?.classList.contains('active');
document.body.style.overflow = doodleActive ? 'hidden' : '';
navToggle?.setAttribute('aria-expanded', 'false');
};
navToggle?.addEventListener('click', openMenu);
navClose?.addEventListener('click', closeMenu);
navBackdrop?.addEventListener('click', closeMenu);
document.querySelectorAll('.nav__link').forEach((link) => {
link.addEventListener('click', closeMenu);
});

// =====================================================
// Scroll: Header, Progress Bar, Back to Top
// Dioptimasi dengan requestAnimationFrame
// =====================================================
const header = document.querySelector('.header');
const progressBar = document.getElementById('scroll-progress');
const backToTopBtn = document.getElementById('back-to-top');
let scrollTicking = false;
const updateScrollUI = () => {
const y = window.scrollY;
header?.classList.toggle('scrolled', y > 50);
const doc = document.documentElement;
const winScroll = doc.scrollTop;
const height = doc.scrollHeight - doc.clientHeight;
const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
if (progressBar) {
  progressBar.style.width = `${scrolled}%`;
}
backToTopBtn?.classList.toggle('visible', winScroll > 300);
scrollTicking = false;
};
const onScroll = () => {
if (!scrollTicking) {
window.requestAnimationFrame(updateScrollUI);
scrollTicking = true;
}
};
window.addEventListener('scroll', onScroll, { passive: true });
updateScrollUI();
backToTopBtn?.addEventListener('click', () => {
window.scrollTo({
top: 0,
behavior: 'smooth',
});
});

// =====================================================
// Scroll Animation
// =====================================================
const observerOptions = {
threshold: 0.1,
rootMargin: '0px 0px -50px 0px',
};
const observer = new IntersectionObserver((entries) => {
entries.forEach((entry) => {
if (entry.isIntersecting) {
entry.target.classList.add('visible');
observer.unobserve(entry.target);
}
});
}, observerOptions);
document.querySelectorAll('.fade-in-up').forEach((el) => {
el.classList.add('animate-on-scroll');
observer.observe(el);
});

// =====================================================
// Auto Year
// =====================================================
const yearSpan = document.getElementById('year');
if (yearSpan) {
yearSpan.textContent = new Date().getFullYear();
}

// =====================================================
// Smooth Scroll
// =====================================================
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
anchor.addEventListener('click', function (e) {
e.preventDefault();
  const target = document.querySelector(this.getAttribute('href'));
  if (target) {
    target.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }
});
});

// =====================================================
// Dark / Light Mode
// =====================================================
const themeToggle = document.getElementById('theme-toggle');
const sunIcon = document.querySelector('.theme-icon-sun');
const moonIcon = document.querySelector('.theme-icon-moon');
const body = document.body;
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
body.classList.add('dark-theme');
if (sunIcon) sunIcon.style.display = 'none';
if (moonIcon) moonIcon.style.display = 'block';
}
themeToggle?.addEventListener('click', () => {
SoundFX.playClick();
body.classList.toggle('dark-theme');
const isDark = body.classList.contains('dark-theme');
if (sunIcon) sunIcon.style.display = isDark ? 'none' : 'block';
if (moonIcon) moonIcon.style.display = isDark ? 'block' : 'none';
localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// =====================================================
// Lightbox Gallery (✨ sekarang mendukung polaroid)
// =====================================================
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.querySelector('.lightbox-close');
const galleryItems = document.querySelectorAll('.polaroid, .bento-item');
const closeLightbox = () => {
lightbox?.classList.remove('show');
const menuActive = navMenu?.classList.contains('active');
const doodleActive = document
  .getElementById('doodle-canvas')
  ?.classList.contains('active');
if (!menuActive && !doodleActive) {
  body.style.overflow = '';
}
SoundFX.playClick();
};
galleryItems.forEach((item) => {
item.addEventListener('click', (e) => {
  // Kalau user klik tombol "Coba Langsung", jangan buka lightbox
  if (e.target.closest('a')) return;
  const img = item.querySelector('.polaroid__img, .bento-img');
  const caption = item.querySelector('.polaroid__title, .bento-overlay span');
  if (img && lightbox && lightboxImg) {
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt || '';
    if (lightboxCaption && caption) {
      lightboxCaption.textContent = caption.textContent;
    }
    lightbox.classList.add('show');
    document.body.style.overflow = 'hidden';
    SoundFX.playPaper(); // 🎵 krss... pop!
  }
});
});
lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => {
if (e.target === lightbox) {
closeLightbox();
}
});
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape') {
closeLightbox();
closeMenu();
}
});

// =====================================================
// Staggered Animation (✨ polaroid ikut animasi)
// =====================================================
const staggerObserver = new IntersectionObserver(
(entries) => {
entries.forEach((entry) => {
if (entry.isIntersecting) {
entry.target.classList.add('visible');
staggerObserver.unobserve(entry.target);
}
});
},
{
threshold: 0.1,
rootMargin: '0px 0px -20px 0px',
}
);
document
.querySelectorAll('.skill-card, .project-card, .bento-item, .polaroid')
.forEach((el, i) => {
el.classList.add('stagger-item');
el.style.transitionDelay = `${(i % 4) * 0.1}s`;
staggerObserver.observe(el);
});

// =====================================================
// DOODLE CANVAS
// - Resize debounce
// - Gambar tetap aman saat resize
// - Auto erase setelah keluar board 10 detik
// - Sound chalk tipis
// =====================================================
const canvas = document.getElementById('doodle-canvas');
const doodleToggle = document.getElementById('doodle-toggle');
if (canvas && doodleToggle) {
const ctx = canvas.getContext('2d');
let isDrawing = false;
 let isDoodleMode = false;
 let isErasing = false;
 let lastX = null;
 let lastY = null;
 let eraseTimeout = null;
 let eraseInterval = null;
 const ERASE_DELAY = 10000;
 const ERASE_STEPS = 28;
 const ERASE_STEP_MS = 80;
 // Resize canvas dengan debounce
 // dan simpan gambar lama supaya tidak hilang total saat resize
 const resizeCanvas = debounce(() => {
   const parent = canvas.parentElement;
   if (!parent) return;
   const newWidth = parent.clientWidth;
   const newHeight = parent.clientHeight;
   if (!newWidth || !newHeight) return;
   if (canvas.width === newWidth && canvas.height === newHeight) return;
   let snapshot = null;
   if (canvas.width > 0 && canvas.height > 0) {
     snapshot = document.createElement('canvas');
     snapshot.width = canvas.width;
     snapshot.height = canvas.height;
     snapshot.getContext('2d').drawImage(canvas, 0, 0);
   }
   canvas.width = newWidth;
   canvas.height = newHeight;
   if (snapshot) {
     ctx.drawImage(snapshot, 0, 0, newWidth, newHeight);
   }
 }, 250);
 resizeCanvas();
 window.addEventListener('resize', resizeCanvas, { passive: true });
 const setBrush = () => {
   ctx.lineWidth = 3;
   ctx.lineCap = 'round';
   ctx.lineJoin = 'round';
   ctx.strokeStyle = body.classList.contains('dark-theme')
     ? '#facc15'
     : '#111111';
 };
 const getPoint = (e) => {
   const rect = canvas.getBoundingClientRect();
   if (e.touches && e.touches[0]) {
     return {
       x: e.touches[0].clientX - rect.left,
       y: e.touches[0].clientY - rect.top,
     };
   }
   return {
     x: e.offsetX ?? (e.clientX - rect.left),
     y: e.offsetY ?? (e.clientY - rect.top),
   };
 };
 // =====================================================
 // Auto erase system
 // =====================================================
 const clearEraseTimers = () => {
   if (eraseTimeout) clearTimeout(eraseTimeout);
   if (eraseInterval) clearInterval(eraseInterval);
   eraseTimeout = null;
   eraseInterval = null;
   isErasing = false;
 };
 const startErase = () => {
   if (isErasing || !isDoodleMode) return;
   isErasing = true;
   let step = 0;
   eraseInterval = setInterval(() => {
     ctx.save();
     ctx.globalCompositeOperation = 'destination-out';
     ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
     ctx.fillRect(0, 0, canvas.width, canvas.height);
     ctx.restore();
     step += 1;
     if (step >= ERASE_STEPS) {
       clearEraseTimers();
       ctx.clearRect(0, 0, canvas.width, canvas.height);
     }
   }, ERASE_STEP_MS);
 };
 const scheduleErase = () => {
   clearEraseTimers();
   if (!isDoodleMode) return;
   eraseTimeout = setTimeout(() => {
     startErase();
   }, ERASE_DELAY);
 };
 const cancelErase = () => {
   clearEraseTimers();
 };
 // =====================================================
 // Drawing logic
 // =====================================================
 const startDrawing = (e) => {
   if (!isDoodleMode) return;
   cancelErase();
   isDrawing = true;
   const point = getPoint(e);
   lastX = point.x;
   lastY = point.y;
   ctx.beginPath();
   ctx.moveTo(point.x, point.y);
 };
 const draw = (e) => {
   if (!isDrawing || !isDoodleMode) return;
   cancelErase();
   const point = getPoint(e);
   const velocity =
     lastX === null
       ? 0
       : Math.hypot(point.x - lastX, point.y - lastY);
   setBrush();
   ctx.lineTo(point.x, point.y);
   ctx.stroke();
   lastX = point.x;
   lastY = point.y;
   SoundFX.playChalk(velocity);
 };
 const stopDrawing = () => {
   isDrawing = false;
   lastX = null;
   lastY = null;
   ctx.beginPath();
 };
 // Mouse
 canvas.addEventListener('mousedown', startDrawing);
 canvas.addEventListener('mousemove', draw);
 canvas.addEventListener('mouseup', stopDrawing);
 canvas.addEventListener('mouseout', stopDrawing);
 // Touch
 canvas.addEventListener(
   'touchstart',
   (e) => {
     if (!isDoodleMode) return;
     e.preventDefault();
     startDrawing(e);
   },
   { passive: false }
 );
 canvas.addEventListener(
   'touchmove',
   (e) => {
     if (!isDoodleMode || !isDrawing) return;
     e.preventDefault();
     draw(e);
   },
   { passive: false }
 );
 canvas.addEventListener('touchend', () => {
   stopDrawing();
   scheduleErase();
 });
 canvas.addEventListener('touchcancel', () => {
   stopDrawing();
   scheduleErase();
 });
 // =====================================================
 // Schedule erase saat keluar dari papan
 // =====================================================
 const board = canvas.closest('.hero') || canvas.parentElement;
 board?.addEventListener('mouseenter', cancelErase);
 board?.addEventListener('mouseleave', scheduleErase);
 document.addEventListener('mouseleave', scheduleErase);
 window.addEventListener('blur', scheduleErase);
 document.addEventListener('visibilitychange', () => {
   if (document.hidden) {
     scheduleErase();
   } else {
     cancelErase();
   }
 });
 // =====================================================
 // Toggle doodle mode
 // =====================================================
 doodleToggle.addEventListener('click', () => {
   isDoodleMode = !isDoodleMode;
   canvas.classList.toggle('active', isDoodleMode);
   doodleToggle.classList.toggle('active', isDoodleMode);
   doodleToggle.setAttribute('aria-pressed', String(isDoodleMode));
   doodleToggle.setAttribute(
     'aria-label',
     isDoodleMode
       ? 'Matikan corat-coret'
       : 'Aktifkan mode corat-coret'
   );
   doodleToggle.textContent = isDoodleMode
     ? '❌ Matikan Corat-Coret'
     : '✏️ Mode Corat-Coret';
   SoundFX.playClick();
   if (isDoodleMode) {
     cancelErase();
     resizeCanvas();
     document.body.style.overflow = 'hidden';
   } else {
     clearEraseTimers();
     const menuActive = navMenu?.classList.contains('active');
     document.body.style.overflow = menuActive ? 'hidden' : '';
   }
 });
}
});