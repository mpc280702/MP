/**
 * js/lib/dom.js — Tiện ích DOM dùng chung cho mọi trang.
 */

export const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Escape chuỗi trước khi chèn vào HTML (cả nội dung lẫn giá trị thuộc tính). */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

/** Chạy hàm khi DOM sẵn sàng (module đã được trình duyệt hoãn tới lúc này, nhưng vẫn an toàn khi gọi muộn). */
export function onReady(fn) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  } else {
    fn();
  }
}

/** Trang hiện tại có nằm trong thư mục con (pages/, admin/) hay không. */
export const inSubfolder = /\/(pages|admin)\//.test(window.location.pathname);

/** Đường dẫn tới API PHP, tính từ trang hiện tại. */
export function apiUrl(file) {
  return `${inSubfolder ? '../' : ''}api/${file}`;
}
