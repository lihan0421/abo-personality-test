import { apiFetch, escapeHtml, setUser, showToast } from '../api.js';
import { navigate } from '../router.js';

export function renderAuth(container, { query }) {
  let mode = query?.get('mode') === 'register' ? 'register' : 'login';
  const nextPath = query?.get('next') || '/user/history';

  function renderForm() {
    const isRegister = mode === 'register';
    container.innerHTML = `
      <div class="container py-5">
        <div class="glass-card p-4 p-lg-5 mx-auto" style="max-width: 480px;">
          <div class="text-center mb-4">
            <div class="cosmic-badge mb-2">星际档案通行证</div>
            <h3 class="fw-bold mb-1">${isRegister ? '注册新账户' : '登录账户'}</h3>
            <p class="small text-secondary mb-0">
              ${isRegister ? '创建账户以保存你的测试记录与完整分析报告。' : '登录后可查看历史测试结果与个人档案。'}
            </p>
          </div>

          <ul class="nav nav-pills subnav-pills nav-fill gap-2 mb-4">
            <li class="nav-item">
              <button type="button" class="nav-link ${!isRegister ? 'active' : ''}" data-mode="login">登录</button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${isRegister ? 'active' : ''}" data-mode="register">注册</button>
            </li>
          </ul>

          <div id="authError" class="alert alert-danger py-2 small d-none"></div>

          <form id="authForm" novalidate>
            <div class="mb-3">
              <label class="form-label small text-secondary" for="authUsername">用户名</label>
              <input id="authUsername" type="text" class="form-control cosmic-input" placeholder="请输入用户名" required autocomplete="username" />
            </div>

            <div class="mb-3">
              <label class="form-label small text-secondary" for="authPassword">密码</label>
              <input id="authPassword" type="password" class="form-control cosmic-input" placeholder="${isRegister ? '至少6位密码' : '请输入密码'}" required autocomplete="${isRegister ? 'new-password' : 'current-password'}" />
            </div>

            ${
              isRegister
                ? `
              <div class="mb-3">
                <label class="form-label small text-secondary" for="authNickname">昵称（可选）</label>
                <input id="authNickname" type="text" class="form-control cosmic-input" placeholder="默认使用用户名" />
              </div>
              <div class="mb-4">
                <label class="form-label small text-secondary" for="authGender">性别（可选，用于测试默认选择）</label>
                <select id="authGender" class="form-select cosmic-select">
                  <option value="">暂不设置</option>
                  <option value="male">男</option>
                  <option value="female">女</option>
                </select>
              </div>
            `
                : '<div class="mb-4"></div>'
            }

            <button type="submit" id="authSubmitBtn" class="btn btn-cosmic w-100 py-2">
              ${isRegister ? '立即注册并登录' : '登录'}
            </button>
          </form>

          <div class="mt-4 pt-3 border-top border-secondary border-opacity-25 text-center small text-secondary">
            默认管理员账号提示可在项目说明文档中查看
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('button[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.getAttribute('data-mode');
        renderForm();
      });
    });

    const errBox = container.querySelector('#authError');
    const submitBtn = container.querySelector('#authSubmitBtn');

    container.querySelector('#authForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.classList.add('d-none');

      const username = container.querySelector('#authUsername').value.trim();
      const password = container.querySelector('#authPassword').value;

      if (!username || !password) {
        errBox.textContent = isRegister ? '用户名和密码不能为空' : '用户名或密码错误';
        errBox.classList.remove('d-none');
        return;
      }

      submitBtn.disabled = true;
      try {
        let data;
        if (isRegister) {
          const nickname = container.querySelector('#authNickname').value.trim();
          const gender = container.querySelector('#authGender').value;
          data = await apiFetch('/api/auth/register', {
            method: 'POST',
            body: { username, password, nickname, gender }
          });
          showToast('注册成功，已自动登录', 'success');
        } else {
          data = await apiFetch('/api/auth/login', {
            method: 'POST',
            body: { username, password }
          });
          showToast('登录成功', 'success');
        }
        setUser(data.user);
        const safeNext = nextPath.startsWith('/') ? nextPath : '/';
        navigate(safeNext, { replace: true });
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('d-none');
        submitBtn.disabled = false;
      }
    });
  }

  renderForm();
}
