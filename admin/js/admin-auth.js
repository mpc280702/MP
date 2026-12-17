/**
 * admin/js/admin-auth.js — Cổng đăng nhập cho Admin Panel.
 *
 * Nạp trong <head> của mọi trang quản trị, TRƯỚC admin.js:
 *  - Ẩn trang cho tới khi xác nhận đã đăng nhập; nếu chưa thì chuyển về login.html.
 *  - Tự gắn header X-CSRF-Token cho mọi request tới ../api/ và chuyển về trang đăng nhập khi hết phiên.
 *  - Thêm nút "Đăng xuất" vào thanh điều hướng và nối form "Đổi mật khẩu" với API thật.
 *
 * Lưu ý: bảo vệ thật nằm ở phía server (api/auth_guard.php). Script này chỉ phục vụ trải nghiệm.
 */
(function () {
  'use strict';

  var AUTH_URL = '../api/admin_auth.php';
  var nativeFetch = window.fetch.bind(window);
  var csrfToken = null;

  document.documentElement.style.visibility = 'hidden';

  function goToLogin() {
    var next = location.pathname.split('/').pop() || 'index.html';
    location.replace('login.html?next=' + encodeURIComponent(next));
  }

  function isApiRequest(url) {
    try {
      var u = new URL(url, location.href);
      return u.origin === location.origin && /\/api\//.test(u.pathname);
    } catch (e) {
      return false;
    }
  }

  var ready = nativeFetch(AUTH_URL + '?action=check', {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Accept': 'application/json' }
  })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (!data || !data.logged_in) {
        goToLogin();
        return new Promise(function () {}); // dừng mọi request tiếp theo
      }
      csrfToken = data.csrf_token;
      window.ADMIN_USER = data.user;
      document.documentElement.style.visibility = '';
      return data;
    })
    .catch(function () {
      // Không gọi được PHP (ví dụ mở file tĩnh hoặc GitHub Pages): không cho vào trang quản trị.
      document.documentElement.style.visibility = '';
      document.addEventListener('DOMContentLoaded', function () {
        document.body.innerHTML =
          '<div style="font-family:sans-serif;max-width:520px;margin:80px auto;padding:24px;text-align:center">' +
          '<h2>Không kết nối được máy chủ quản trị</h2>' +
          '<p>Trang quản trị cần chạy trên máy chủ PHP (XAMPP). Hãy mở qua http://localhost/… thay vì mở file trực tiếp.</p></div>';
      });
      return new Promise(function () {});
    });

  window.adminAuthReady = ready;

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!isApiRequest(url) || url.indexOf('admin_auth.php') !== -1) {
      return nativeFetch(input, init);
    }
    return ready.then(function () {
      var opts = Object.assign({}, init || {});
      var headers = new Headers(opts.headers || (typeof input !== 'string' && input.headers) || {});
      if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
      opts.headers = headers;
      opts.credentials = 'same-origin';
      return nativeFetch(input, opts).then(function (res) {
        if (res.status === 401) goToLogin();
        return res;
      });
    });
  };

  window.adminLogout = function () {
    return nativeFetch(AUTH_URL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken || '' },
      body: JSON.stringify({ action: 'logout' })
    }).finally(function () {
      location.replace('login.html');
    });
  };

  window.changeAdminPassword = function () {
    var curr = document.getElementById('admin-curr-pass');
    var next = document.getElementById('admin-new-pass');
    var notify = function (msg) {
      if (typeof window.showToast === 'function') window.showToast(msg); else alert(msg);
    };
    if (!curr || !next) return;
    if (next.value.length < 10) {
      notify('Mật khẩu mới phải có ít nhất 10 ký tự.');
      return;
    }
    nativeFetch(AUTH_URL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken || '' },
      body: JSON.stringify({ action: 'change_password', current_password: curr.value, new_password: next.value })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        notify(data.success ? data.message : (data.error || 'Không đổi được mật khẩu.'));
        if (data.success) { curr.value = ''; next.value = ''; }
      })
      .catch(function () { notify('Không kết nối được máy chủ.'); });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var nav = document.querySelector('.sidebar-nav');
    if (nav && !document.getElementById('admin-logout-link')) {
      var a = document.createElement('a');
      a.href = '#';
      a.id = 'admin-logout-link';
      a.className = 'nav-item';
      a.innerHTML = '<span class="material-symbols-outlined">logout</span><span>Đăng xuất</span>';
      a.addEventListener('click', function (e) { e.preventDefault(); window.adminLogout(); });
      nav.appendChild(a);
    }
  });
})();
