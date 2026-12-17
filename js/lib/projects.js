/**
 * js/lib/projects.js — Dự án do quản trị viên thêm (lưu ở localStorage và đồng bộ từ api/projects.php).
 * Dùng chung cho trang chủ (main.js) và trang Dự Án (filter.js).
 */

import { apiUrl } from './dom.js';

const STORAGE_KEY = 'mp_custom_projects';
const DEFAULT_IMAGE = 'assets/images/ulibee-product-campaign-kv.jpg';
const DEFAULT_DESCRIPTION = 'Dự án thiết kế sáng tạo hoàn thiện bởi Cao Ngọc Minh.';

export function readStoredProjects() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(list) ? list.filter((p) => p && p.name) : [];
  } catch (error) {
    console.error('Không đọc được danh sách dự án đã lưu', error);
    return [];
  }
}

/** Gọi lại khi tab quản trị khác thêm/xóa dự án. */
export function onStoredProjectsChange(callback) {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) callback();
  });
}

const projectKey = (p) => String(p.id ?? p.name).toLowerCase().trim();
const nameKey = (p) => String(p.name).toLowerCase().trim();

/**
 * Lấy dự án từ API và gộp vào localStorage (theo id hoặc tên).
 * Trả về true nếu có dự án mới để trang vẽ lại.
 */
export async function syncProjectsFromApi() {
  try {
    const res = await fetch(apiUrl('projects.php'), { headers: { Accept: 'application/json' } });
    if (!res.ok) return false;
    const body = await res.json();
    if (!body?.success || !Array.isArray(body.data) || body.data.length === 0) return false;

    const local = readStoredProjects();
    const ids = new Set(local.map(projectKey));
    const names = new Set(local.map(nameKey));
    const fresh = body.data.filter((p) => p?.name && !ids.has(projectKey(p)) && !names.has(nameKey(p)));
    if (fresh.length === 0) return false;

    localStorage.setItem(STORAGE_KEY, JSON.stringify([...fresh, ...local]));
    return true;
  } catch {
    // Không có PHP (ví dụ GitHub Pages): chỉ dùng dữ liệu đã lưu.
    return false;
  }
}

/** Chỉ chấp nhận ảnh http(s), data:image hoặc đường dẫn tương đối trong site. */
function safeImage(raw) {
  const value = String(raw || '').trim();
  if (/^https?:\/\//i.test(value) || /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value)) return value;
  if (value && !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('//')) return value;
  return DEFAULT_IMAGE;
}

/** Đường dẫn ảnh tính từ trang hiện tại (base là '' cho trang gốc, '../' cho pages/). */
export function resolveImage(raw, base) {
  const image = safeImage(raw);
  if (/^(https?:|data:)/i.test(image)) return image;
  return base + image.replace(/^(\.\.\/|\.\/)+/, '');
}

const CATEGORY_RULES = [
  { match: ['Packaging'], slug: 'brand editorial', badge: 'Packaging', sub: 'Eco / Commercial' },
  { match: ['Key Visual'], slug: 'brand motion', badge: 'Key Visual', sub: 'Digital Ads' },
  { match: ['UI/UX'], slug: 'uiux', badge: 'UI/UX', sub: 'Web & Mobile' },
  { match: ['Menu', 'POSM'], slug: 'brand editorial', badge: 'Menu & POSM', sub: 'F&B Design' },
  { match: ['Đồ Họa', 'Poster'], slug: 'motion', badge: 'Motion Poster', sub: 'Typography' },
];

/** Chuẩn hóa một dự án thành dữ liệu hiển thị cho thẻ dự án. */
export function toCardModel(p, imageBase) {
  const category = String(p.category || 'Brand Identity');
  const rule = CATEGORY_RULES.find((r) => r.match.some((m) => category.includes(m)));

  let tags = [];
  if (typeof p.tags === 'string') tags = p.tags.split(',').map((t) => t.trim()).filter(Boolean);
  else if (Array.isArray(p.tags)) tags = p.tags.map(String);
  if (tags.length === 0) tags = [category, p.status || 'Hoàn thành', 'Portfolio 2026'];

  return {
    id: p.id,
    name: String(p.name),
    slug: rule?.slug ?? 'brand',
    badge: p.badge || rule?.badge || 'Branding',
    subBadge: rule?.sub ?? category,
    tags,
    image: resolveImage(p.image, imageBase),
    client: p.client || 'Khách hàng',
    year: p.year || '2026',
    role: p.role || 'Graphic Designer',
    description: p.description || DEFAULT_DESCRIPTION,
  };
}
