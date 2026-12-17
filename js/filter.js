/**
 * js/filter.js — Trang Dự Án (pages/selected-work.html): lọc theo nhóm, xem nhanh dự án,
 * và hiển thị dự án do quản trị viên thêm. Nạp bằng <script type="module">.
 *
 * HTML không còn onclick: nút lọc dùng data-filter, thẻ xem nhanh dùng data-project-modal,
 * nút đóng dùng data-modal-close.
 */

import { escapeHtml, onReady } from './lib/dom.js';
import { onStoredProjectsChange, readStoredProjects, syncProjectsFromApi, toCardModel } from './lib/projects.js';

const STATIC_PROJECT_COUNT = 12;

/* Dữ liệu xem nhanh cho các dự án 5 - 12 (dự án 1 - 4 có trang case study riêng). */
const PROJECT_DETAILS = {
  5: {
    title: 'Dê Âm Chay — Menu & POSM F&B',
    client: 'Dê Âm Chay • 2023 - 2024',
    role: 'In-house Designer',
    image: '../assets/images/portfolio-workspace-mockup.jpg',
    badges: [
      { text: 'F&B Design', class: 'text-white border-white/15' },
      { text: 'Menu & POSM', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Menu nhiều trang', 'Standee POSM', 'Event Banner', 'In-house Branding'],
    desc: 'Hệ thống thiết kế nhận diện F&B hoàn chỉnh cho chuỗi nhà hàng Dê Âm Chay: Menu gáy lò xo nhiều trang, standee để bàn, banner sự kiện khai trương, đồng phục nhân viên và ấn phẩm POSM truyền thông trực tiếp tại điểm bán.'
  },
  6: {
    title: 'Vincent Holdings — Identity System',
    client: 'Vincent Holdings • 2021 - 2022',
    role: 'Graphic Designer',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAQj4tBwWsRL4cYfcUhZhqpizXDufObLbldt2MPiLxT3qx9FfK8_0lul99mEdCJVYlP4TUl-pg49us8biNcFpFitoFJKvx_I_tWT37vzNjR2t3QEJJiEl0QrIKI71nnmrx279wMemlI4FESJEu-mSo7x6EGyDBixqtHA4RenHGWlR6eMWXF4sjT8Hcsnvo2M0nJE6YSL3zunXR6-jNx5Ib9-XSElaliqNA-eZLfO1CZ6HbXvmrjlh21',
    badges: [
      { text: 'Corporate', class: 'text-white border-white/15' },
      { text: 'Brand Identity', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Letterhead', 'Company Profile', 'Marketing Assets', 'Stationery'],
    desc: 'Thiết kế hệ thống văn phòng phẩm, ấn phẩm truyền thông nội bộ, profile doanh nghiệp chuẩn B2B và bộ mẫu tiếp thị số nhận diện thương hiệu cho tập đoàn Vincent Holdings.'
  },
  7: {
    title: 'Vortex — Kinetic Typography',
    client: 'Creative Lab • 2024',
    role: 'Type Designer',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCajGjM2pgdQmHSjT4yMnt-C50C2EKZ5N42MC2CVjPXDKobbI7tSzwD3TaKtHgtjQnrKYwVJjsAUGPD5Iu8pkSo4qi3v9ddggTAcoBtFuQzNpx5JsgVPFz2w3JXJnKnEvBhrSNtZvOrhoVHUKtDjNCO3ac0CbyOSaVVnLL3cr8J1u173pcf6fYlar1C9FYK-VfbOxfwwaeGWn-Ab9PB3xdFEAru97qhdepnq5VR_EopDdj_ZoiYqqVV',
    badges: [
      { text: 'Motion', class: 'text-white border-white/15' },
      { text: 'Typography', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Variable Font', 'Sound Reactive', 'Motion Poster', 'Experimental'],
    desc: 'Dự án nghệ thuật chữ chuyển động thể nghiệm áp dụng thuật toán tương tác âm thanh: các đường nét font chữ biến đổi độ dày và giãn nở linh hoạt theo tần số nhịp điệu âm nhạc.'
  },
  8: {
    title: 'EcoPack — Sustainable Packaging',
    client: 'EcoPack Concept • 2024',
    role: 'Graphic Designer',
    image: '../assets/images/lamee-isometric-mockup.jpg',
    badges: [
      { text: 'Packaging', class: 'text-white border-white/15' },
      { text: 'Eco-Friendly', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Kraft Box', 'Eco Tag', 'Dieline Layout', 'Minimal Ink'],
    desc: 'Thiết kế bao bì nhãn mác sinh học từ giấy kraft tái chế và mực in gốc đậu nành. Quy chuẩn bế khuôn dieline chính xác, tối ưu hóa diện tích in ấn và thân thiện môi trường.'
  },
  9: {
    title: 'Glow Cosmetics — E-Commerce KV',
    client: 'Glow Cosmetics • 2024',
    role: 'Visual Designer',
    image: '../assets/images/ulibee-product-campaign-kv.jpg',
    badges: [
      { text: 'E-Commerce', class: 'text-white border-white/15' },
      { text: 'Key Visual', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Shopee Mall Banner', 'TikTok Shop', 'Mega Sale Ads', 'CTR Optimization'],
    desc: 'Thiết kế trọn gói visual bán hàng cho chiến dịch Mega Sale: banner trang chủ Shopee Mall, gian hàng TikTok Shop, ảnh sản phẩm thumbnail và video mockup tăng tỷ lệ click (CTR).'
  },
  10: {
    title: 'Neon Nights — Music Event Posters',
    client: 'Music Festival • 2023',
    role: 'Poster Designer',
    image: '../assets/images/net-que-isometric-mockup.jpg',
    badges: [
      { text: 'Poster', class: 'text-white border-white/15' },
      { text: 'Event Series', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Event Poster', 'Neon Glow', 'Typography', 'Social Teaser'],
    desc: 'Chuỗi poster quảng bá đại nhạc hội Neon Nights: xử lý dải màu phát quang Cyberpunk, nghệ thuật xếp chữ đa tầng và các ấn phẩm truyền thông mạng xã hội viral.'
  },
  11: {
    title: 'Urban Coffee — Takeaway Identity',
    client: 'Urban Coffee • 2024',
    role: 'Graphic Designer',
    image: '../assets/images/lamee-isometric-mockup.jpg',
    badges: [
      { text: 'Coffee Brand', class: 'text-white border-white/15' },
      { text: 'Takeaway POSM', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['Paper Cup', 'Wall Menu', 'Loyalty Card', 'Packaging'],
    desc: 'Hệ thống nhận diện cà phê mang đi phong cách hiện đại tối giản: ly giấy in 2 mặt, túi chữ T, thẻ thành viên tích điểm và bảng menu LED điện tử tại quầy order.'
  },
  12: {
    title: 'Aura App — UI/UX Experience',
    client: 'Aura Concept • 2025',
    role: 'UI/UX Designer',
    image: '../assets/images/portfolio-3d-screens.jpg',
    badges: [
      { text: 'Mobile App', class: 'text-white border-white/15' },
      { text: 'UI/UX', class: 'text-[#00DF89] border-[#00DF89]/30' }
    ],
    tags: ['UX User Flow', 'Dark Theme UI', 'Figma Prototype', 'Design System'],
    desc: 'Nghiên cứu trải nghiệm người dùng và xây dựng giao diện ứng dụng phong cách sống trên Figma: hệ thống Dark Mode dịu mắt, micro-interactions tinh tế và interactive prototype.'
  }
};

const ACTIVE_CLASSES = ['btn-accent-gradient', 'shadow-md'];
const IDLE_CLASSES = ['bg-[#072C24]', 'text-[#DDE8E4]', 'border', 'border-white/15'];

function filterProjects(category, activeBtn) {
  for (const btn of document.querySelectorAll('.filter-btn')) {
    btn.classList.remove(...ACTIVE_CLASSES, 'bg-white', 'text-primary-green', 'text-[#04201A]');
    btn.classList.add(...IDLE_CLASSES);
    btn.setAttribute('aria-pressed', 'false');
  }
  if (activeBtn) {
    activeBtn.classList.remove('bg-[#072C24]', 'text-[#DDE8E4]', 'border-white/15');
    activeBtn.classList.add(...ACTIVE_CLASSES);
    activeBtn.setAttribute('aria-pressed', 'true');
  }

  let visible = 0;
  for (const card of document.querySelectorAll('.project-card')) {
    const show = category === 'all' || (card.dataset.category || '').split(' ').includes(category);
    card.style.display = show ? 'flex' : 'none';
    if (show) visible += 1;
  }

  const countEl = document.getElementById('project-count');
  if (countEl) countEl.textContent = String(visible);
}

/* ---------- Hộp xem nhanh dự án ---------- */

let lastFocused = null;

function openProjectModal(id) {
  const data = PROJECT_DETAILS[id];
  const modal = document.getElementById('project-modal');
  if (!data || !modal) return;

  const set = (elId, fn) => {
    const el = document.getElementById(elId);
    if (el) fn(el);
  };
  set('modal-img', (img) => {
    img.src = data.image;
    img.alt = data.title;
  });
  set('modal-client', (el) => { el.textContent = data.client; });
  set('modal-role', (el) => { el.textContent = `Role: ${data.role || 'Graphic Designer'}`; });
  set('modal-title', (el) => { el.textContent = data.title; });
  set('modal-desc', (el) => { el.textContent = data.desc; });
  set('modal-badges', (el) => {
    el.innerHTML = data.badges.map((b) =>
      `<span class="px-3 py-1 rounded-full bg-[#04201A]/90 backdrop-blur font-roboto text-[10px] font-bold uppercase border ${b.class}">${escapeHtml(b.text)}</span>`
    ).join('');
  });
  set('modal-tags', (el) => {
    el.innerHTML = data.tags.map((t) =>
      `<span class="text-[11px] font-bold bg-[#04201A] text-[#B8D3CB] px-2.5 py-1 rounded border border-[#00DF89]/20">${escapeHtml(t)}</span>`
    ).join('');
  });

  lastFocused = document.activeElement;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(() => {
    modal.classList.remove('opacity-0');
    modal.querySelector('.transform')?.classList.replace('scale-95', 'scale-100');
    modal.querySelector('[data-modal-close]')?.focus();
  }, 10);
  document.body.style.overflow = 'hidden';
}

function closeProjectModal() {
  const modal = document.getElementById('project-modal');
  if (!modal || modal.classList.contains('hidden')) return;

  modal.classList.add('opacity-0');
  modal.querySelector('.transform')?.classList.replace('scale-100', 'scale-95');
  setTimeout(() => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    lastFocused?.focus?.();
  }, 300);
}

/* ---------- Dự án do quản trị viên thêm ---------- */

function renderCustomProjects() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  grid.querySelectorAll('.dynamic-project-card').forEach((el) => el.remove());
  const projects = readStoredProjects();
  const total = STATIC_PROJECT_COUNT + projects.length;

  const countEl = document.getElementById('project-count');
  if (countEl) countEl.textContent = String(total);
  const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
  if (allBtn) allBtn.textContent = `Tất Cả (${total})`;

  // Thêm ngược để dự án mới nhất nằm trên cùng.
  projects.toReversed().forEach((project, idx) => {
    const p = toCardModel(project, '../');
    const key = `custom_${p.id ?? idx}`;

    PROJECT_DETAILS[key] = {
      title: p.name,
      client: `${p.client} • ${p.year}`,
      role: p.role,
      image: p.image,
      badges: [
        { text: p.badge, class: 'text-white border-white/15' },
        { text: p.subBadge, class: 'text-[#00DF89] border-[#00DF89]/30' },
      ],
      tags: p.tags,
      desc: p.description,
    };

    const card = document.createElement('div');
    card.className = 'project-card dynamic-project-card group flex flex-col bg-[#072C24] rounded-2xl overflow-hidden shadow-xl border border-[#00DF89]/40 hover:border-[#00DF89] hover:shadow-2xl hover:shadow-[#00DF89]/20 transition-all duration-300 cursor-pointer text-left';
    card.dataset.category = p.slug;
    card.dataset.projectModal = key;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Xem preview dự án ${p.name}`);
    card.innerHTML = `
      <div class="relative w-full h-72 sm:h-80 overflow-hidden bg-[#04201A]">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async" draggable="false" width="400" height="320">
        <div class="badge-overlay absolute top-4 left-4 flex gap-2 pointer-events-none">
          <span class="px-3 py-1 rounded-full bg-[#04201A]/90 backdrop-blur font-roboto text-[10px] font-bold text-white uppercase border border-white/15">${escapeHtml(p.badge)}</span>
          <span class="px-3 py-1 rounded-full bg-[#00DF89]/20 backdrop-blur font-roboto text-[10px] font-bold text-[#00DF89] uppercase border border-[#00DF89]/40">${escapeHtml(p.subBadge)}</span>
        </div>
      </div>
      <div class="p-6 flex flex-col flex-grow justify-between">
        <div>
          <div class="flex items-center justify-between text-xs text-[#B8D3CB] mb-1.5 font-medium">
            <span>${escapeHtml(p.client)} • ${escapeHtml(p.year)}</span>
            <span class="text-[#00DF89] font-bold">Role: ${escapeHtml(p.role)}</span>
          </div>
          <h3 class="font-roboto text-xl font-bold text-white group-hover:text-[#00DF89] transition-colors mb-2">${escapeHtml(p.name)}</h3>
          <div class="flex flex-wrap gap-1.5 mb-3">
            ${p.tags.slice(0, 3).map((t) => `<span class="text-[10px] font-bold bg-[#04201A] text-[#B8D3CB] px-2 py-0.5 rounded border border-[#00DF89]/20">${escapeHtml(t)}</span>`).join('')}
          </div>
          <p class="text-xs sm:text-sm text-[#DDE8E4] line-clamp-2 leading-relaxed">${escapeHtml(p.description)}</p>
        </div>
        <div class="mt-6 pt-4 flex items-center justify-between text-white font-roboto text-xs font-bold uppercase tracking-wider border-t border-white/15 group-hover:text-[#00DF89] transition-colors">
          <span>Xem Preview Chi Tiết</span>
          <span class="material-symbols-outlined text-sm group-hover:scale-125 transition-transform">visibility</span>
        </div>
      </div>
    `;
    grid.prepend(card);
  });
}

/* ---------- Gắn sự kiện (một lần, theo kiểu ủy quyền) ---------- */

onReady(() => {
  document.addEventListener('click', (event) => {
    const filterBtn = event.target.closest('[data-filter]');
    if (filterBtn) {
      filterProjects(filterBtn.dataset.filter, filterBtn);
      return;
    }
    if (event.target.closest('[data-modal-close]') || event.target.id === 'project-modal') {
      closeProjectModal();
      return;
    }
    const card = event.target.closest('[data-project-modal]');
    if (card) openProjectModal(card.dataset.projectModal);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeProjectModal();
      return;
    }
    const card = event.target.closest?.('[data-project-modal]');
    if (card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openProjectModal(card.dataset.projectModal);
    }
  });

  renderCustomProjects();
  syncProjectsFromApi().then((changed) => changed && renderCustomProjects());
  onStoredProjectsChange(renderCustomProjects);
});
