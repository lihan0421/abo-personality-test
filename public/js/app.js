import { apiFetch, escapeHtml, onAuthChange, refreshAuth, setUser, showToast } from './api.js';
import { initRouter, navigate, registerRoute, renderCurrentRoute } from './router.js';
import { initSciFiBackground } from './scifi-bg.js';
import { renderHome } from './views/home.js';
import { renderKnowledge } from './views/knowledge.js';
import { renderTest } from './views/test.js';
import { renderReport } from './views/report.js';
import { renderAuth } from './views/auth.js';
import { renderUser } from './views/user.js';
import { renderAdmin } from './views/admin.js';

function initLiquidGlassLight() {
  let pending = false;
  let lastEvent = null;

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      lastEvent = e;
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(() => {
        pending = false;
        const ev = lastEvent;
        if (!ev) return;
        const card = ev.target?.closest?.('.glass-card, .option-card, .gender-choice-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = ((ev.clientX - rect.left) / rect.width) * 100;
        const y = ((ev.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
      });
    },
    { passive: true }
  );
}

function renderNavAuth(user) {
  const area = document.getElementById('navAuthArea');
  if (!area) return;

  if (!user) {
    area.innerHTML = `
      <a href="/auth?mode=login" data-link class="btn btn-outline-cosmic btn-sm px-3" data-nav="auth">登录</a>
      <a href="/auth?mode=register" data-link class="btn btn-cosmic btn-sm px-3">注册</a>
    `;
    return;
  }

  const displayName = escapeHtml(user.nickname || user.username);
  const adminBtn =
    user.role === 'admin'
      ? `<a href="/admin" data-link class="btn btn-outline-warning btn-sm px-3" data-nav="admin">后台管理</a>`
      : '';

  area.innerHTML = `
    ${adminBtn}
    <a href="/user/history" data-link class="btn btn-outline-cosmic btn-sm px-3" data-nav="user">
      ${displayName}
    </a>
    <button type="button" id="logoutBtn" class="btn btn-link btn-sm text-secondary text-decoration-none px-2">退出</button>
  `;

  area.querySelector('#logoutBtn')?.addEventListener('click', async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      showToast('已安全退出登录', 'info');
      if (window.location.pathname.startsWith('/user') || window.location.pathname.startsWith('/admin')) {
        navigate('/');
      } else {
        renderCurrentRoute();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

// Register SPA routes
registerRoute('/', renderHome, 'home');
registerRoute('/knowledge', (el) => renderKnowledge(el, { params: { tab: 'intro' } }), 'knowledge');
registerRoute('/knowledge/:tab', renderKnowledge, 'knowledge');
registerRoute('/test', renderTest, 'test');
registerRoute('/report/:id', renderReport, 'test');
registerRoute('/auth', renderAuth, 'auth');
registerRoute('/user', (el) => renderUser(el, { params: { tab: 'profile' } }), 'user');
registerRoute('/user/:tab', renderUser, 'user');
registerRoute('/admin', renderAdmin, 'admin');
registerRoute('/admin/:tab', renderAdmin, 'admin');

onAuthChange(renderNavAuth);
initSciFiBackground(document.getElementById('scifiCanvas'));
initLiquidGlassLight();
initRouter();

(async () => {
  await refreshAuth();
  renderCurrentRoute();
})();
