document.addEventListener('DOMContentLoaded', () => {
  // ===== Cinematic Loader Timeline =====
  const loader = document.getElementById('loader');
  if (loader) {
    setTimeout(() => { loader.classList.add('fade-out'); document.body.style.overflow = ''; }, 5000);
    setTimeout(() => { loader.remove(); }, 5500);
  }

  // ===== Mobile Menu Toggle =====
  const navMenu = document.getElementById('nav-menu');
  const navToggle = document.getElementById('nav-toggle');
  const navClose = document.getElementById('nav-close');
  
  navToggle?.addEventListener('click', () => {
    navMenu?.classList.add('active');
    document.body.style.overflow = 'hidden';
  });
  navClose?.addEventListener('click', () => {
    navMenu?.classList.remove('active');
    document.body.style.overflow = '';
  });
  document.querySelectorAll('.nav__link').forEach(link => {
    link.addEventListener('click', () => {
      navMenu?.classList.remove('active');
      document.body.style.overflow = '';
    });
  });

  // ===== Header Scroll Effect =====
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    header?.classList.toggle('scrolled', window.scrollY > 50);
  });

  // ===== Scroll Animations =====
  const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);
  document.querySelectorAll('.fade-in-up').forEach(el => {
    el.classList.add('animate-on-scroll');
    observer.observe(el);
  });

  // ===== Auto Year in Footer =====
  const yearSpan = document.getElementById('year');
  if (yearSpan) yearSpan.textContent = new Date().getFullYear();

  // ===== Smooth Scroll =====
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ===== Dark/Light Mode Toggle (Chalkboard Theme) =====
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
    body.classList.toggle('dark-theme');
    const isDark = body.classList.contains('dark-theme');
    if (sunIcon) sunIcon.style.display = isDark ? 'none' : 'block';
    if (moonIcon) moonIcon.style.display = isDark ? 'block' : 'none';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });

  // ===== Lightbox for Gallery =====
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.querySelector('.lightbox-close');
  const bentoItems = document.querySelectorAll('.bento-item');
  
  bentoItems.forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('.bento-img');
      const caption = item.querySelector('.bento-overlay span');
      if (img && lightbox && lightboxImg) {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        const captionText = document.getElementById('lightbox-caption');
        if (captionText && caption) captionText.textContent = caption.textContent;
        lightbox.classList.add('show');
        document.body.style.overflow = 'hidden';
      }
    });
  });
  
  const closeLightbox = () => {
    lightbox?.classList.remove('show');
    document.body.style.overflow = '';
  };
  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

  // ===== Scroll Progress & Back to Top =====
  window.addEventListener('scroll', () => {
    const winScroll = document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    const progressBar = document.getElementById('scroll-progress');
    if (progressBar) progressBar.style.width = scrolled + "%";
    
    const backToTopBtn = document.getElementById('back-to-top');
    backToTopBtn?.classList.toggle('visible', winScroll > 300);
  });
  
  document.getElementById('back-to-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ===== Staggered Animations =====
  const staggerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        staggerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });
  
  document.querySelectorAll('.skill-card, .project-card, .bento-item').forEach((el, i) => {
    el.classList.add('stagger-item');
    el.style.transitionDelay = `${(i % 4) * 0.1}s`;
    staggerObserver.observe(el);
  });

  // ===== EASTER EGG: Interactive Doodle Canvas =====
  const canvas = document.getElementById('doodle-canvas');
  const doodleToggle = document.getElementById('doodle-toggle');
  
  if (canvas && doodleToggle) {
    const ctx = canvas.getContext('2d');
    let isDrawing = false;
    let isDoodleMode = false;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement.offsetWidth;
      canvas.height = canvas.parentElement.offsetHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const startDrawing = (e) => {
      if (!isDoodleMode) return;
      isDrawing = true;
      ctx.beginPath();
      ctx.moveTo(e.offsetX || (e.clientX - canvas.getBoundingClientRect().left), e.offsetY || (e.clientY - canvas.getBoundingClientRect().top));
    };
    
    const draw = (e) => {
      if (!isDrawing || !isDoodleMode) return;
      const x = e.offsetX || (e.clientX - canvas.getBoundingClientRect().left);
      const y = e.offsetY || (e.clientY - canvas.getBoundingClientRect().top);
      
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = body.classList.contains('dark-theme') ? '#facc15' : '#111111';
      
      ctx.lineTo(x, y);
      ctx.stroke();
    };
    
    const stopDrawing = () => {
      isDrawing = false;
      ctx.beginPath();
    };

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    // Touch support
    canvas.addEventListener('touchstart', (e) => {
      if (!isDoodleMode) return;
      e.preventDefault();
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      isDrawing = true;
      ctx.beginPath();
      ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
    }, { passive: false });
    
    canvas.addEventListener('touchmove', (e) => {
      if (!isDoodleMode || !isDrawing) return;
      e.preventDefault();
      const touch = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
      ctx.stroke();
    }, { passive: false });
    
    canvas.addEventListener('touchend', stopDrawing);

    // Toggle Doodle Mode
    doodleToggle.addEventListener('click', () => {
      isDoodleMode = !isDoodleMode;
      canvas.classList.toggle('active', isDoodleMode);
      doodleToggle.classList.toggle('active', isDoodleMode);
      doodleToggle.textContent = isDoodleMode ? '❌ Matikan Corat-Coret' : '✏️ Mode Corat-Coret';
      
      // Prevent scrolling while drawing on mobile
      document.body.style.overflow = isDoodleMode ? 'hidden' : '';
    });
  }
});