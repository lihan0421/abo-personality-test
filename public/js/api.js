const PENDING_REPORT_KEY = 'abo_pending_report';

export const state = {
  user: null,
  authChecked: false
};

let authListener = null;

export function onAuthChange(fn) {
  authListener = fn;
}

export function setUser(user) {
  state.user = user || null;
  state.authChecked = true;
  if (typeof authListener === 'function') {
    authListener(state.user);
  }
}

export async function apiFetch(url, options = {}) {
  const init = {
    method: options.method || 'GET',
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    credentials: 'same-origin'
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }

  let res;
  try {
    res = await fetch(url, init);
  } catch {
    const err = new Error('网络请求失败，请检查服务是否正常运行');
    err.status = 0;
    throw err;
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || (payload && payload.ok === false)) {
    const err = new Error(payload?.error || `请求失败（${res.status}）`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload?.data;
}

export async function refreshAuth() {
  try {
    const data = await apiFetch('/api/auth/me');
    setUser(data?.user || null);
    return state.user;
  } catch {
    setUser(null);
    return null;
  }
}

export function savePendingReport(data) {
  try {
    sessionStorage.setItem(PENDING_REPORT_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function getPendingReport() {
  try {
    const raw = sessionStorage.getItem(PENDING_REPORT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingReport() {
  try {
    sessionStorage.removeItem(PENDING_REPORT_KEY);
  } catch {
    // ignore
  }
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function mainTypeMeta(mainType) {
  if (mainType === 'Alpha') {
    return { badgeClass: 'badge-alpha', borderClass: 'border-alpha', textClass: 'text-alpha', label: 'Alpha 主导/探索' };
  }
  if (mainType === 'Beta') {
    return { badgeClass: 'badge-beta', borderClass: 'border-beta', textClass: 'text-beta', label: 'Beta 系统/稳定' };
  }
  return { badgeClass: 'badge-omega', borderClass: 'border-omega', textClass: 'text-omega', label: 'Omega 连接/共情' };
}

export function genderLabel(gender) {
  if (gender === 'male') return '男';
  if (gender === 'female') return '女';
  return '未设置';
}

export function showToast(message, variant = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const colorMap = {
    success: 'text-bg-success',
    danger: 'text-bg-danger',
    warning: 'text-bg-warning',
    info: 'text-bg-dark border border-info'
  };
  const cls = colorMap[variant] || colorMap.info;

  const el = document.createElement('div');
  el.className = `toast align-items-center ${cls} border-0 shadow`;
  el.setAttribute('role', 'alert');
  el.setAttribute('aria-live', 'assertive');
  el.setAttribute('aria-atomic', 'true');
  const closeBtnClass = variant === 'warning' ? 'btn-close' : 'btn-close btn-close-white';
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="${closeBtnClass} me-2 m-auto" data-bs-dismiss="toast" aria-label="关闭"></button>
    </div>
  `;
  container.appendChild(el);
  const toast = new window.bootstrap.Toast(el, { delay: 3400 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  toast.show();
}

export function showModal({ title, bodyHtml, size = '', footerHtml = '' }) {
  const root = document.getElementById('modalRoot');
  if (!root) return null;

  const modalId = `cosmicModal_${Date.now()}`;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div class="modal fade" id="${modalId}" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}">
        <div class="modal-content cosmic-modal">
          <div class="modal-header border-secondary border-opacity-25">
            <h5 class="modal-title fw-bold">${escapeHtml(title)}</h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="关闭"></button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${footerHtml ? `<div class="modal-footer border-secondary border-opacity-25">${footerHtml}</div>` : ''}
        </div>
      </div>
    </div>
  `;
  const modalEl = wrapper.firstElementChild;
  root.appendChild(modalEl);

  const instance = new window.bootstrap.Modal(modalEl);
  modalEl.addEventListener('hidden.bs.modal', () => {
    instance.dispose();
    modalEl.remove();
  });
  instance.show();
  return { modalEl, instance };
}

export function showConfirm({ title = '确认操作', message, confirmText = '确认', confirmVariant = 'btn-danger' }) {
  return new Promise((resolve) => {
    let settled = false;
    const { modalEl, instance } = showModal({
      title,
      bodyHtml: `<p class="mb-0 text-light">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">取消</button>
        <button type="button" class="btn ${escapeHtml(confirmVariant)}" data-role="confirm-btn">${escapeHtml(confirmText)}</button>
      `
    });
    modalEl.querySelector('[data-role="confirm-btn"]').addEventListener('click', () => {
      settled = true;
      instance.hide();
      resolve(true);
    });
    modalEl.addEventListener('hidden.bs.modal', () => {
      if (!settled) resolve(false);
    });
  });
}

export function formatDateTime(str) {
  if (!str) return '-';
  return String(str).replace('T', ' ').slice(0, 19);
}
