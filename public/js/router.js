const routes = [];

export function registerRoute(pattern, handler, navKey = '') {
  const keys = [];
  const regexStr = pattern
    .replace(/\//g, '\\/')
    .replace(/:([a-zA-Z0-9_]+)/g, (_m, key) => {
      keys.push(key);
      return '([^\\/]+)';
    });
  routes.push({
    regex: new RegExp(`^${regexStr}$`),
    keys,
    handler,
    navKey
  });
}

export function navigate(path, { replace = false } = {}) {
  const target = path.startsWith('/') ? path : `/${path}`;
  if (replace) {
    window.history.replaceState({}, '', target);
  } else {
    window.history.pushState({}, '', target);
  }
  collapseMobileNav();
  renderCurrentRoute();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function collapseMobileNav() {
  const nav = document.getElementById('mainNav');
  if (nav && nav.classList.contains('show') && window.bootstrap?.Collapse) {
    const inst = window.bootstrap.Collapse.getInstance(nav);
    if (inst) inst.hide();
  }
}

export function renderCurrentRoute() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(window.location.search);

  let matched = null;
  let params = {};

  for (const r of routes) {
    const m = pathname.match(r.regex);
    if (m) {
      matched = r;
      r.keys.forEach((k, i) => {
        params[k] = decodeURIComponent(m[i + 1]);
      });
      break;
    }
  }

  updateActiveNav(matched?.navKey || '');

  if (matched) {
    matched.handler(appEl, { params, query: searchParams, pathname });
  } else {
    appEl.innerHTML = `
      <div class="container py-5 text-center">
        <div class="glass-card p-5 mx-auto" style="max-width: 520px;">
          <h2 class="fw-bold mb-3">404 · 星域未找到</h2>
          <p class="text-secondary mb-4">你访问的页面坐标不存在，请返回首页继续探索。</p>
          <a href="/" data-link class="btn btn-cosmic px-4">返回首页</a>
        </div>
      </div>
    `;
  }
}

function updateActiveNav(navKey) {
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-nav') === navKey);
  });
}

export function initRouter() {
  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[data-link]');
    if (!anchor) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('http')) return;
    e.preventDefault();
    navigate(href);
  });

  window.addEventListener('popstate', () => {
    renderCurrentRoute();
  });
}
