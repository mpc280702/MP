/**
 * js/main.js — Hiệu ứng và điều hướng dùng chung cho mọi trang công khai.
 * Nạp bằng <script type="module">.
 */

import { escapeHtml, hasFinePointer, onReady, prefersReducedMotion } from './lib/dom.js';
import { onStoredProjectsChange, readStoredProjects, syncProjectsFromApi, toCardModel } from './lib/projects.js';

const scrollState = () => {
  const top = window.scrollY || document.documentElement.scrollTop;
  const height = document.documentElement.scrollHeight - window.innerHeight;
  return { top, progress: height > 0 ? Math.min(1, Math.max(0, top / height)) : 0 };
};

function animateCounters() {
  const counters = document.querySelectorAll('.counter-number');
  if (!counters.length) return;

  const format = (el, value) => {
    const { prefix = '', suffix = '', pad = '1', decimal } = el.dataset;
    const text = decimal === 'true'
      ? value.toFixed(1)
      : Math.floor(value).toString().padStart(Number.parseInt(pad, 10), '0');
    el.textContent = `${prefix}${text}${suffix}`;
  };
  const target = (el) => Number.parseFloat(el.dataset.target || '0');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    counters.forEach((el) => format(el, target(el)));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      obs.unobserve(el);

      const end = target(el);
      const duration = Number.parseInt(el.dataset.duration || '1800', 10);
      let start;

      const step = (now) => {
        start ??= now;
        const t = Math.min((now - start) / duration, 1);
        const eased = t === 1 ? 1 : 1 - 2 ** (-10 * t);
        format(el, t === 1 ? end : eased * end);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.2 });

  counters.forEach((el) => observer.observe(el));
}

function initScrollProgressBar() {
  let bar = document.getElementById('scroll-progress-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'scroll-progress-bar';
    document.body.prepend(bar);
  }

  const update = () => {
    bar.style.width = `${scrollState().progress * 100}%`;
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

function initBackToTop() {
  let btn = document.getElementById('back-to-top');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'back-to-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Cuộn lên đầu trang');
    btn.innerHTML = `
      <svg class="progress-ring" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
        <circle class="progress-ring-bg" cx="24" cy="24" r="21" fill="transparent"
                stroke="rgba(0, 223, 137, 0.15)" stroke-width="2.5"></circle>
        <circle class="progress-ring-circle" id="btt-circle" cx="24" cy="24" r="21" fill="transparent"
                stroke="#00DF89" stroke-width="2.5" stroke-dasharray="131.95" stroke-dashoffset="131.95"
                stroke-linecap="round"></circle>
      </svg>
      <span class="material-symbols-outlined text-[20px] text-[#00DF89]" aria-hidden="true">arrow_upward</span>
    `;
    document.body.append(btn);
  }

  const circle = document.getElementById('btt-circle');
  const circumference = 2 * Math.PI * 21;

  const onScroll = () => {
    const { top, progress } = scrollState();
    btn.classList.toggle('is-visible', top > 320);
    if (circle) circle.style.strokeDashoffset = String(circumference - progress * circumference);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
  onScroll();
}

function initSpotlightCards() {
  if (prefersReducedMotion) return;

  for (const card of document.querySelectorAll('.project-card, .capability-card, .case-card, .spotlight-card')) {
    card.classList.add('spotlight-card');
    card.addEventListener('mousemove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
    }, { passive: true });
  }
}

function initTiltCards() {
  if (!hasFinePointer || prefersReducedMotion) return;

  for (const card of document.querySelectorAll('.tilt-card, .project-card')) {
    let ticking = false;
    card.classList.add('tilt-card');

    card.addEventListener('mousemove', (event) => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const dx = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
        const dy = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
        card.style.transform =
          `perspective(1000px) rotateX(${(-dy * 4.5).toFixed(2)}deg) rotateY(${(dx * 4.5).toFixed(2)}deg) translateY(-4px)`;
        ticking = false;
      });
    }, { passive: true });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  }
}

function initScrollReveal() {
  const elements = document.querySelectorAll(
    '.reveal-on-scroll, .reveal-stagger, .reveal-scale, .reveal-slide-left, .reveal-slide-right'
  );
  if (!elements.length) return;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      obs.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  elements.forEach((el) => observer.observe(el));
}

function initHeroParticles() {
  if (prefersReducedMotion) return;

  let canvas = document.getElementById('hero-particles');
  const heroSection = document.querySelector('section:has(.heading-hero), section');
  if (!canvas && heroSection) {
    canvas = document.createElement('canvas');
    canvas.id = 'hero-particles';
    heroSection.prepend(canvas);
  }
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  const resize = () => {
    const parent = canvas.parentElement;
    width = canvas.width = parent ? parent.offsetWidth : window.innerWidth;
    height = canvas.height = parent ? parent.offsetHeight : window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const particles = Array.from({ length: Math.min(50, Math.floor((width * height) / 18000)) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.45,
    vy: (Math.random() - 0.5) * 0.45,
    radius: Math.random() * 1.8 + 0.8,
    color: Math.random() > 0.4 ? 'rgba(0, 223, 137,' : 'rgba(163, 230, 53,',
    alpha: Math.random() * 0.45 + 0.2,
  }));

  let frameId = null;
  let paused = false;

  const draw = () => {
    if (paused) return;
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p, i) => {
      p.x = (p.x + p.vx + width) % width;
      p.y = (p.y + p.vy + height) % height;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `${p.color}${p.alpha})`;
      ctx.fill();

      for (const p2 of particles.slice(i + 1)) {
        const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (dist >= 110) continue;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = `rgba(0, 223, 137, ${(1 - dist / 110) * 0.14})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    });

    frameId = requestAnimationFrame(draw);
  };

  // Dừng vẽ khi phần hero ra khỏi màn hình để tiết kiệm pin.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && paused) {
          paused = false;
          draw();
        } else if (!entry.isIntersecting) {
          paused = true;
          if (frameId) cancelAnimationFrame(frameId);
          frameId = null;
        }
      }
    }, { threshold: 0.05 }).observe(canvas.parentElement || canvas);
  }

  draw();
}

function initButtonRipples() {
  if (prefersReducedMotion) return;

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.btn-primary, .btn-secondary, .btn-accent-gradient');
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const diameter = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple-circle';
    Object.assign(ripple.style, {
      width: `${diameter}px`,
      height: `${diameter}px`,
      left: `${event.clientX - rect.left - diameter / 2}px`,
      top: `${event.clientY - rect.top - diameter / 2}px`,
    });
    button.append(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
}

const MENU_ICON = '<span class="material-symbols-outlined text-[24px]" aria-hidden="true">menu</span>';
const CLOSE_ICON = '<span class="material-symbols-outlined text-[24px]" aria-hidden="true">close</span>';

function initNavigation() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');

  if (menuBtn && menu) {
    const setOpen = (open) => {
      menu.classList.toggle('hidden', !open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.innerHTML = open ? CLOSE_ICON : MENU_ICON;
    };

    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-controls', 'mobile-menu');
    menuBtn.addEventListener('click', () => setOpen(menu.classList.contains('hidden')));
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
  }

  // Đánh dấu mục menu của trang hiện tại.
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  for (const link of document.querySelectorAll('header nav a, #mobile-menu a')) {
    const href = (link.getAttribute('href') || '').split(/[#?]/)[0].replace(/^(\.\.?\/)+/, '');
    if (!href) continue;

    const isHome = currentPage === 'index.html' && href === 'index.html';
    const isCurrent = href !== 'index.html' && href.includes(currentPage);
    if (isHome || isCurrent) {
      link.classList.add(link.classList.contains('nav-pill-item') ? 'nav-pill-active' : 'nav-link-active-mobile');
    }
  }
}

/** Thẻ không phải <a> nhưng có data-href thì vẫn bấm được như liên kết. */
function initCardLinks() {
  document.addEventListener('click', (event) => {
    const card = event.target.closest('[data-href]');
    if (!card || card.matches('a') || event.target.closest('a, button')) return;
    window.location.href = card.dataset.href;
  });
}

function renderHomeProjects() {
  const grid = document.querySelector('#selected-work .grid');
  if (!grid) return;

  grid.querySelectorAll('.home-dynamic-project-card').forEach((el) => el.remove());

  for (const project of readStoredProjects()) {
    const p = toCardModel(project, '');
    const card = document.createElement('a');
    card.href = 'pages/selected-work.html';
    card.className = 'project-card home-dynamic-project-card group';
    card.innerHTML = `
      <div class="relative w-full h-64 sm:h-72 overflow-hidden bg-[#04201A]">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async" draggable="false" width="400" height="320">
        <div class="badge-overlay absolute top-3.5 left-3.5 flex gap-2">
          <span class="badge-pill">${escapeHtml(p.badge)}</span>
          <span class="badge-pill badge-accent">${escapeHtml(p.subBadge)}</span>
        </div>
      </div>
      <div class="p-5 sm:p-6 flex flex-col justify-between flex-grow">
        <div>
          <div class="flex items-center justify-between text-xs text-[#B8D3CB] mb-1.5 font-medium">
            <span>${escapeHtml(p.client)} • ${escapeHtml(p.year)}</span>
            <span class="text-[#00DF89] font-bold">Role: ${escapeHtml(p.role)}</span>
          </div>
          <h3 class="font-roboto text-lg sm:text-xl font-bold text-white group-hover:text-[#00DF89] transition-colors mb-2">${escapeHtml(p.name)}</h3>
          <div class="flex flex-wrap gap-1.5 mb-3">
            ${p.tags.slice(0, 3).map((t) => `<span class="badge-tag">${escapeHtml(t)}</span>`).join('')}
          </div>
          <p class="body-text line-clamp-2">${escapeHtml(p.description)}</p>
        </div>
        <div class="flex items-center justify-between mt-5 pt-3.5 border-t border-[#00DF89]/15">
          <span class="inline-flex items-center text-xs font-bold uppercase tracking-wider text-[#00DF89] gap-1 group-hover:underline">
            <span>Xem Chi Tiết</span>
            <span class="material-symbols-outlined text-sm">arrow_forward</span>
          </span>
          <span class="material-symbols-outlined text-[#00DF89] text-base group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform">north_east</span>
        </div>
      </div>
    `;
    grid.prepend(card);
  }
}

onReady(() => {
  initScrollProgressBar();
  initBackToTop();
  initSpotlightCards();
  initTiltCards();
  initScrollReveal();
  initHeroParticles();
  initButtonRipples();
  animateCounters();
  initNavigation();
  initCardLinks();

  if (document.getElementById('selected-work')) {
    renderHomeProjects();
    syncProjectsFromApi().then((changed) => changed && renderHomeProjects());
    onStoredProjectsChange(renderHomeProjects);
  }

  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Cho CSS biết người dùng muốn giảm chuyển động.
  document.documentElement.dataset.reducedMotion = String(prefersReducedMotion);
});
