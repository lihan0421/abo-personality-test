import {
  apiFetch,
  escapeHtml,
  formatDateTime,
  genderLabel,
  mainTypeMeta,
  setUser,
  showConfirm,
  showToast,
  state
} from '../api.js';
import { navigate } from '../router.js';

export async function renderUser(container, { params }) {
  if (!state.user) {
    navigate(`/auth?mode=login&next=${encodeURIComponent(window.location.pathname)}`, { replace: true });
    return;
  }

  const activeTab = ['profile', 'history', 'settings'].includes(params?.tab) ? params.tab : 'profile';

  container.innerHTML = `
    <div class="container py-4 py-lg-5">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <div class="cosmic-badge mb-2">用户中心</div>
          <h2 class="fw-bold mb-1">${escapeHtml(state.user.nickname || state.user.username)}</h2>
          <p class="small text-secondary mb-0">管理个人信息、回看测试历史记录与调整账户安全设置。</p>
        </div>
        <a href="/test" data-link class="btn btn-cosmic btn-sm px-4">发起新测试</a>
      </div>

      <ul class="nav nav-pills subnav-pills gap-2 mb-4">
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'profile' ? 'active' : ''}" href="/user/profile" data-link>个人信息</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'history' ? 'active' : ''}" href="/user/history" data-link>测试历史</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'settings' ? 'active' : ''}" href="/user/settings" data-link>账户设置</a>
        </li>
      </ul>

      <div id="userTabContent"></div>
    </div>
  `;

  const contentEl = container.querySelector('#userTabContent');
  if (activeTab === 'profile') {
    renderProfileTab(contentEl);
  } else if (activeTab === 'history') {
    await renderHistoryTab(contentEl);
  } else {
    renderSettingsTab(contentEl);
  }
}

function renderProfileTab(el) {
  const u = state.user;
  el.innerHTML = `
    <div class="glass-card p-4 p-lg-5" style="max-width: 680px;">
      <h4 class="fw-bold mb-4">个人资料</h4>
      <form id="profileForm">
        <div class="mb-3">
          <label class="form-label small text-secondary">用户名（不可修改）</label>
          <input type="text" class="form-control cosmic-input" value="${escapeHtml(u.username)}" disabled />
        </div>
        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label small text-secondary" for="profileNickname">昵称</label>
            <input id="profileNickname" type="text" class="form-control cosmic-input" value="${escapeHtml(u.nickname || '')}" placeholder="输入显示昵称" />
          </div>
          <div class="col-md-6">
            <label class="form-label small text-secondary" for="profileGender">性别</label>
            <select id="profileGender" class="form-select cosmic-select">
              <option value="" ${!u.gender ? 'selected' : ''}>未设置</option>
              <option value="male" ${u.gender === 'male' ? 'selected' : ''}>男</option>
              <option value="female" ${u.gender === 'female' ? 'selected' : ''}>女</option>
            </select>
          </div>
        </div>
        <div class="mb-4">
          <label class="form-label small text-secondary" for="profileBio">个人简介</label>
          <textarea id="profileBio" class="form-control cosmic-textarea" rows="3" maxlength="300" placeholder="简单介绍一下自己…">${escapeHtml(u.bio || '')}</textarea>
        </div>
        <div class="small text-secondary mb-3">
          账户角色：${u.role === 'admin' ? '管理员' : '普通用户'} · 当前性别设定：${genderLabel(u.gender)} · 注册时间：${escapeHtml(formatDateTime(u.created_at))}
        </div>
        <button type="submit" class="btn btn-cosmic px-4">保存个人资料</button>
      </form>
    </div>
  `;

  el.querySelector('#profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nickname = el.querySelector('#profileNickname').value.trim();
    const gender = el.querySelector('#profileGender').value;
    const bio = el.querySelector('#profileBio').value.trim();
    try {
      const data = await apiFetch('/api/user/profile', {
        method: 'PUT',
        body: { nickname, gender, bio }
      });
      setUser(data.user);
      showToast('个人资料已更新', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

async function renderHistoryTab(el) {
  el.innerHTML = `<div class="text-secondary py-4">正在读取测试记录…</div>`;
  let records = [];
  try {
    records = await apiFetch('/api/test/records');
  } catch (err) {
    el.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    return;
  }

  if (!records || records.length === 0) {
    el.innerHTML = `
      <div class="glass-card p-5 text-center">
        <h5 class="fw-bold mb-2">暂无测试记录</h5>
        <p class="small text-secondary mb-4">完成20道星际情境题后点击「保存测试结果」，即可在这里随时查看历史报告。</p>
        <a href="/test" data-link class="btn btn-cosmic px-4">去完成第一次测试</a>
      </div>
    `;
    return;
  }

  const rowsHtml = records
    .map((r) => {
      const meta = mainTypeMeta(r.main_type);
      return `
        <tr>
          <td class="small text-secondary">${escapeHtml(formatDateTime(r.created_at))}</td>
          <td>
            <span class="badge ${meta.badgeClass} rounded-pill me-2">${escapeHtml(r.main_type)}</span>
            <strong>${escapeHtml(r.type_name)}</strong>
          </td>
          <td class="small">${escapeHtml(r.pheromone)}</td>
          <td class="small text-secondary">${genderLabel(r.gender)}</td>
          <td class="text-end text-nowrap">
            <a href="/report/${r.id}" data-link class="btn btn-sm btn-outline-cosmic me-1">查看报告</a>
            <button type="button" class="btn btn-sm btn-outline-danger" data-delete-id="${r.id}">删除</button>
          </td>
        </tr>
      `;
    })
    .join('');

  el.innerHTML = `
    <div class="glass-card p-3 p-md-4">
      <div class="table-responsive">
        <table class="table table-cosmic table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>测试时间</th>
              <th>人格类型结果</th>
              <th>信息素</th>
              <th>性别维度</th>
              <th class="text-end">操作</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;

  el.querySelectorAll('button[data-delete-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-id');
      const ok = await showConfirm({
        title: '删除测试记录',
        message: '确定要删除这条测试记录吗？删除后无法恢复。',
        confirmText: '确认删除'
      });
      if (!ok) return;
      try {
        await apiFetch(`/api/test/records/${id}`, { method: 'DELETE' });
        showToast('测试记录已删除', 'success');
        await renderHistoryTab(el);
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

function renderSettingsTab(el) {
  el.innerHTML = `
    <div class="row g-4">
      <div class="col-lg-6">
        <div class="glass-card p-4 h-100">
          <h5 class="fw-bold mb-3">修改密码</h5>
          <form id="passwordForm">
            <div class="mb-3">
              <label class="form-label small text-secondary" for="currentPassword">当前密码</label>
              <input id="currentPassword" type="password" class="form-control cosmic-input" required />
            </div>
            <div class="mb-3">
              <label class="form-label small text-secondary" for="newPassword">新密码（至少6位）</label>
              <input id="newPassword" type="password" class="form-control cosmic-input" minlength="6" required />
            </div>
            <div class="mb-4">
              <label class="form-label small text-secondary" for="confirmNewPassword">确认新密码</label>
              <input id="confirmNewPassword" type="password" class="form-control cosmic-input" minlength="6" required />
            </div>
            <button type="submit" class="btn btn-cosmic px-4">更新密码</button>
          </form>
        </div>
      </div>

      <div class="col-lg-6">
        <div class="glass-card p-4 h-100" style="border-color: rgba(239, 68, 68, 0.35);">
          <h5 class="fw-bold text-danger mb-2">注销账户</h5>
          <p class="small text-secondary mb-3">
            注销账户将永久删除你的个人资料和全部测试历史记录，此操作不可撤销。
          </p>
          <form id="deleteAccountForm">
            <div class="mb-3">
              <label class="form-label small text-secondary" for="deletePassword">输入当前密码确认注销</label>
              <input id="deletePassword" type="password" class="form-control cosmic-input" placeholder="请输入当前密码" required />
            </div>
            <button type="submit" class="btn btn-outline-danger px-4">永久注销账户</button>
          </form>
        </div>
      </div>
    </div>
  `;

  el.querySelector('#passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = el.querySelector('#currentPassword').value;
    const newPassword = el.querySelector('#newPassword').value;
    const confirmNewPassword = el.querySelector('#confirmNewPassword').value;

    if (newPassword !== confirmNewPassword) {
      showToast('两次输入的新密码不一致', 'warning');
      return;
    }

    try {
      await apiFetch('/api/user/password', {
        method: 'PUT',
        body: { currentPassword, newPassword }
      });
      e.target.reset();
      showToast('密码修改成功', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  el.querySelector('#deleteAccountForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = el.querySelector('#deletePassword').value;
    const ok = await showConfirm({
      title: '确认注销账户',
      message: '此操作会永久删除你的账户及所有测试记录，确定继续吗？',
      confirmText: '确认注销'
    });
    if (!ok) return;

    try {
      await apiFetch('/api/user/account', {
        method: 'DELETE',
        body: { password }
      });
      setUser(null);
      showToast('账户已注销', 'info');
      navigate('/');
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}
