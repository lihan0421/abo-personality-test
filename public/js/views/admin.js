import {
  apiFetch,
  escapeHtml,
  formatDateTime,
  genderLabel,
  mainTypeMeta,
  showConfirm,
  showModal,
  showToast,
  state
} from '../api.js';
import { navigate } from '../router.js';

export async function renderAdmin(container, { params }) {
  if (!state.user) {
    navigate('/auth?mode=login&next=/admin', { replace: true });
    return;
  }
  if (state.user.role !== 'admin') {
    container.innerHTML = `
      <div class="container py-5 text-center">
        <div class="glass-card p-5 mx-auto" style="max-width: 520px;">
          <h4 class="fw-bold mb-2">无访问权限</h4>
          <p class="text-secondary mb-4">后台管理系统仅限管理员账户访问。</p>
          <a href="/" data-link class="btn btn-outline-cosmic px-4">返回首页</a>
        </div>
      </div>
    `;
    return;
  }

  const activeTab = ['types', 'questions', 'articles', 'users'].includes(params?.tab) ? params.tab : 'types';

  container.innerHTML = `
    <div class="container py-4 py-lg-5">
      <div class="mb-4">
        <div class="cosmic-badge mb-2" style="color: var(--alpha-color); background: var(--alpha-soft); border-color: var(--alpha-border);">
          后台管理系统
        </div>
        <h2 class="fw-bold mb-1">内容与用户管理控制台</h2>
        <p class="small text-secondary mb-0">所有修改保存后立即在前台网站生效。</p>
      </div>

      <ul class="nav nav-pills subnav-pills gap-2 mb-4">
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'types' ? 'active' : ''}" href="/admin/types" data-link>人格类型管理</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'questions' ? 'active' : ''}" href="/admin/questions" data-link>测试题目管理</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'articles' ? 'active' : ''}" href="/admin/articles" data-link>知识库与配对管理</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'users' ? 'active' : ''}" href="/admin/users" data-link>用户管理</a>
        </li>
      </ul>

      <div id="adminTabContent">
        <div class="text-secondary py-4">正在加载后台数据…</div>
      </div>
    </div>
  `;

  const contentEl = container.querySelector('#adminTabContent');
  try {
    if (activeTab === 'types') await renderTypesAdmin(contentEl);
    else if (activeTab === 'questions') await renderQuestionsAdmin(contentEl);
    else if (activeTab === 'articles') await renderArticlesAdmin(contentEl);
    else await renderUsersAdmin(contentEl);
  } catch (err) {
    contentEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

// ---- 1. Personality Types Management ----
async function renderTypesAdmin(el) {
  const types = await apiFetch('/api/types');
  el.innerHTML = `
    <div class="glass-card p-3 p-md-4">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5 class="fw-bold mb-0">12种人格类型列表</h5>
        <span class="small text-secondary">点击「编辑」更新名称、信息素、性格特征、鉴定详情与人生课题</span>
      </div>
      <div class="table-responsive">
        <table class="table table-cosmic table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>主类型</th>
              <th>类型名称</th>
              <th>信息素</th>
              <th>性格特征标签</th>
              <th>人生课题</th>
              <th class="text-end">操作</th>
            </tr>
          </thead>
          <tbody>
            ${types
              .map((t) => {
                const meta = mainTypeMeta(t.main_type);
                return `
                  <tr>
                    <td><span class="badge ${meta.badgeClass} rounded-pill">${escapeHtml(t.main_type)}</span></td>
                    <td class="fw-semibold">${escapeHtml(t.name)}</td>
                    <td class="small">${escapeHtml(t.pheromone)}</td>
                    <td class="small text-secondary">${escapeHtml(t.traits)}</td>
                    <td class="small text-secondary" style="max-width: 220px;">${escapeHtml(t.life_lesson)}</td>
                    <td class="text-end">
                      <button type="button" class="btn btn-sm btn-outline-cosmic" data-edit-type="${t.id}">编辑</button>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  el.querySelectorAll('button[data-edit-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-edit-type'));
      const t = types.find((item) => item.id === id);
      if (!t) return;

      const { modalEl, instance } = showModal({
        title: `编辑人格类型：${t.name}`,
        size: 'modal-lg',
        bodyHtml: `
          <div id="typeFormErr" class="alert alert-danger py-2 small d-none"></div>
          <form id="editTypeForm">
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small text-secondary">类型名称 *</label>
                <input name="name" class="form-control cosmic-input" value="${escapeHtml(t.name)}" />
              </div>
              <div class="col-md-6">
                <label class="form-label small text-secondary">信息素名称 *</label>
                <input name="pheromone" class="form-control cosmic-input" value="${escapeHtml(t.pheromone)}" />
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label small text-secondary">性格特征标签 *</label>
              <input name="traits" class="form-control cosmic-input" value="${escapeHtml(t.traits)}" />
            </div>
            <div class="mb-3">
              <label class="form-label small text-secondary">鉴定详情 *</label>
              <textarea name="description" class="form-control cosmic-textarea" rows="5">${escapeHtml(t.description)}</textarea>
            </div>
            <div class="mb-2">
              <label class="form-label small text-secondary">人生课题 *</label>
              <input name="life_lesson" class="form-control cosmic-input" value="${escapeHtml(t.life_lesson)}" />
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">取消</button>
          <button type="button" class="btn btn-cosmic" id="saveTypeBtn">保存修改</button>
        `
      });

      modalEl.querySelector('#saveTypeBtn').addEventListener('click', async () => {
        const form = modalEl.querySelector('#editTypeForm');
        const errEl = modalEl.querySelector('#typeFormErr');
        errEl.classList.add('d-none');

        const payload = {
          name: form.name.value.trim(),
          pheromone: form.pheromone.value.trim(),
          traits: form.traits.value.trim(),
          description: form.description.value.trim(),
          life_lesson: form.life_lesson.value.trim()
        };

        try {
          await apiFetch(`/api/admin/types/${id}`, { method: 'PUT', body: payload });
          instance.hide();
          showToast('人格类型已更新并立即生效', 'success');
          await renderTypesAdmin(el);
        } catch (err) {
          errEl.textContent = err.message;
          errEl.classList.remove('d-none');
        }
      });
    });
  });
}

// ---- 2. Questions Management ----
async function renderQuestionsAdmin(el) {
  const questions = await apiFetch('/api/questions');

  el.innerHTML = `
    <div class="glass-card p-3 p-md-4">
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h5 class="fw-bold mb-0">测试题目管理（当前 ${questions.length} 道）</h5>
          <div class="small text-secondary">至少保留20道题目；可使用上移/下移按钮调整顺序。</div>
        </div>
        <button type="button" class="btn btn-cosmic btn-sm px-3" id="addQuestionBtn">新增题目</button>
      </div>
      <div class="table-responsive">
        <table class="table table-cosmic table-hover align-middle mb-0">
          <thead>
            <tr>
              <th style="width: 64px;">顺序</th>
              <th>题干</th>
              <th>选项摘要 (A/B/C/D)</th>
              <th class="text-end" style="width: 210px;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${questions
              .map(
                (q, idx) => `
              <tr>
                <td><span class="badge badge-beta rounded-pill">${idx + 1}</span></td>
                <td class="fw-semibold" style="min-width: 200px;">${escapeHtml(q.prompt)}</td>
                <td class="small text-secondary">
                  A: ${escapeHtml(q.option_a)} ｜ B: ${escapeHtml(q.option_b)} ｜ C: ${escapeHtml(q.option_c)} ｜ D: ${escapeHtml(q.option_d)}
                </td>
                <td class="text-end text-nowrap">
                  <button type="button" class="btn btn-sm btn-outline-cosmic px-2" data-move="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="btn btn-sm btn-outline-cosmic px-2 me-1" data-move="down" data-idx="${idx}" ${idx === questions.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="btn btn-sm btn-outline-cosmic me-1" data-edit-q="${q.id}">编辑</button>
                  <button type="button" class="btn btn-sm btn-outline-danger" data-del-q="${q.id}">删除</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  function openQuestionModal(question = null) {
    const isEdit = Boolean(question);
    const { modalEl, instance } = showModal({
      title: isEdit ? '编辑测试题目' : '新增测试题目',
      size: 'modal-lg',
      bodyHtml: `
        <div id="qFormErr" class="alert alert-danger py-2 small d-none"></div>
        <form id="questionForm">
          <div class="mb-3">
            <label class="form-label small text-secondary">题干 *</label>
            <input name="prompt" class="form-control cosmic-input" value="${escapeHtml(question?.prompt || '')}" />
          </div>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small text-secondary">A 选项（Alpha倾向）*</label>
              <input name="option_a" class="form-control cosmic-input" value="${escapeHtml(question?.option_a || '')}" />
            </div>
            <div class="col-md-6">
              <label class="form-label small text-secondary">B 选项（Exploratory Alpha倾向）*</label>
              <input name="option_b" class="form-control cosmic-input" value="${escapeHtml(question?.option_b || '')}" />
            </div>
            <div class="col-md-6">
              <label class="form-label small text-secondary">C 选项（Beta倾向）*</label>
              <input name="option_c" class="form-control cosmic-input" value="${escapeHtml(question?.option_c || '')}" />
            </div>
            <div class="col-md-6">
              <label class="form-label small text-secondary">D 选项（Omega倾向）*</label>
              <input name="option_d" class="form-control cosmic-input" value="${escapeHtml(question?.option_d || '')}" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">取消</button>
        <button type="button" class="btn btn-cosmic" id="saveQBtn">${isEdit ? '保存修改' : '确认新增'}</button>
      `
    });

    modalEl.querySelector('#saveQBtn').addEventListener('click', async () => {
      const form = modalEl.querySelector('#questionForm');
      const errEl = modalEl.querySelector('#qFormErr');
      errEl.classList.add('d-none');

      const payload = {
        prompt: form.prompt.value.trim(),
        option_a: form.option_a.value.trim(),
        option_b: form.option_b.value.trim(),
        option_c: form.option_c.value.trim(),
        option_d: form.option_d.value.trim()
      };

      try {
        if (isEdit) {
          await apiFetch(`/api/admin/questions/${question.id}`, { method: 'PUT', body: payload });
          showToast('题目已更新', 'success');
        } else {
          await apiFetch('/api/admin/questions', { method: 'POST', body: payload });
          showToast('题目已新增', 'success');
        }
        instance.hide();
        await renderQuestionsAdmin(el);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('d-none');
      }
    });
  }

  el.querySelector('#addQuestionBtn').addEventListener('click', () => openQuestionModal(null));

  el.querySelectorAll('button[data-edit-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-edit-q'));
      const q = questions.find((item) => item.id === id);
      if (q) openQuestionModal(q);
    });
  });

  el.querySelectorAll('button[data-move]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const dir = btn.getAttribute('data-move');
      const idx = Number(btn.getAttribute('data-idx'));
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= questions.length) return;
      const orderedIds = questions.map((item) => item.id);
      [orderedIds[idx], orderedIds[swapIdx]] = [orderedIds[swapIdx], orderedIds[idx]];
      try {
        await apiFetch('/api/admin/questions/reorder', {
          method: 'PUT',
          body: { orderedIds }
        });
        showToast('题目顺序已调整', 'success');
        await renderQuestionsAdmin(el);
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });

  el.querySelectorAll('button[data-del-q]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-del-q'));
      if (questions.length <= 20) {
        showToast('至少保留20道题目', 'warning');
        return;
      }
      const ok = await showConfirm({
        title: '删除测试题目',
        message: '确定删除该道题目吗？',
        confirmText: '确认删除'
      });
      if (!ok) return;
      try {
        await apiFetch(`/api/admin/questions/${id}`, { method: 'DELETE' });
        showToast('题目已删除', 'success');
        await renderQuestionsAdmin(el);
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

// ---- 3. Knowledge Articles & Pairings Management ----
async function renderArticlesAdmin(el) {
  const [articles, pairingData, types] = await Promise.all([
    apiFetch('/api/articles'),
    apiFetch('/api/pairings'),
    apiFetch('/api/types')
  ]);
  const pairings = pairingData?.pairings || [];

  el.innerHTML = `
    <div class="glass-card p-3 p-md-4 mb-4">
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h5 class="fw-bold mb-0">知识库文章管理</h5>
          <div class="small text-secondary">维护「ABO宇宙设定介绍」与「配对底层原则」说明内容。</div>
        </div>
        <button type="button" class="btn btn-cosmic btn-sm px-3" id="addArticleBtn">新增文章</button>
      </div>
      <div class="table-responsive">
        <table class="table table-cosmic table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>分类</th>
              <th>标题</th>
              <th>摘要</th>
              <th class="text-end" style="width: 150px;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${articles
              .map(
                (a) => `
              <tr>
                <td>
                  <span class="badge ${a.category === 'worldview' ? 'badge-beta' : 'badge-omega'} rounded-pill">
                    ${a.category === 'worldview' ? '世界观设定' : '配对原则'}
                  </span>
                </td>
                <td class="fw-semibold">${escapeHtml(a.title)}</td>
                <td class="small text-secondary">${escapeHtml(a.summary || '-')}</td>
                <td class="text-end text-nowrap">
                  <button type="button" class="btn btn-sm btn-outline-cosmic me-1" data-edit-article="${a.id}">编辑</button>
                  <button type="button" class="btn btn-sm btn-outline-danger" data-del-article="${a.id}">删除</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="glass-card p-3 p-md-4">
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h5 class="fw-bold mb-0">宇宙级配对公式管理（当前 ${pairings.length} 组）</h5>
          <div class="small text-secondary">维护前台「配对公式说明」及测试报告匹配结果。</div>
        </div>
        <button type="button" class="btn btn-cosmic btn-sm px-3" id="addPairingBtn">新增配对公式</button>
      </div>
      <div class="table-responsive">
        <table class="table table-cosmic table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>标题</th>
              <th>组合</th>
              <th>适合类型</th>
              <th class="text-end" style="width: 150px;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${pairings
              .map(
                (p) => `
              <tr>
                <td class="fw-semibold">${escapeHtml(p.title)}</td>
                <td class="small text-beta">${escapeHtml(p.combination)}</td>
                <td class="small text-secondary">${escapeHtml(p.suitable_for)}</td>
                <td class="text-end text-nowrap">
                  <button type="button" class="btn btn-sm btn-outline-cosmic me-1" data-edit-pairing="${p.id}">编辑</button>
                  <button type="button" class="btn btn-sm btn-outline-danger" data-del-pairing="${p.id}">删除</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  function openArticleModal(article = null) {
    const isEdit = Boolean(article);
    const { modalEl, instance } = showModal({
      title: isEdit ? '编辑知识库文章' : '新增知识库文章',
      size: 'modal-lg',
      bodyHtml: `
        <div id="artErr" class="alert alert-danger py-2 small d-none"></div>
        <form id="articleForm">
          <div class="row g-3 mb-3">
            <div class="col-md-4">
              <label class="form-label small text-secondary">文章分类 *</label>
              <select name="category" class="form-select cosmic-select">
                <option value="worldview" ${article?.category === 'worldview' ? 'selected' : ''}>世界观设定</option>
                <option value="pairing_principles" ${article?.category === 'pairing_principles' ? 'selected' : ''}>配对原则</option>
              </select>
            </div>
            <div class="col-md-8">
              <label class="form-label small text-secondary">标题 *</label>
              <input name="title" class="form-control cosmic-input" value="${escapeHtml(article?.title || '')}" />
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label small text-secondary">摘要（可选）</label>
            <input name="summary" class="form-control cosmic-input" value="${escapeHtml(article?.summary || '')}" />
          </div>
          <div class="mb-2">
            <label class="form-label small text-secondary">正文内容 *</label>
            <textarea name="content" class="form-control cosmic-textarea" rows="8">${escapeHtml(article?.content || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">取消</button>
        <button type="button" class="btn btn-cosmic" id="saveArtBtn">${isEdit ? '保存修改' : '确认新增'}</button>
      `
    });

    modalEl.querySelector('#saveArtBtn').addEventListener('click', async () => {
      const form = modalEl.querySelector('#articleForm');
      const errEl = modalEl.querySelector('#artErr');
      errEl.classList.add('d-none');

      const payload = {
        category: form.category.value,
        title: form.title.value.trim(),
        summary: form.summary.value.trim(),
        content: form.content.value.trim()
      };

      try {
        if (isEdit) {
          await apiFetch(`/api/admin/articles/${article.id}`, { method: 'PUT', body: payload });
          showToast('文章已更新', 'success');
        } else {
          await apiFetch('/api/admin/articles', { method: 'POST', body: payload });
          showToast('文章已新增', 'success');
        }
        instance.hide();
        await renderArticlesAdmin(el);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('d-none');
      }
    });
  }

  function openPairingModal(pairing = null) {
    const isEdit = Boolean(pairing);
    const typeOptions = (selected) =>
      types
        .map(
          (t) => `<option value="${escapeHtml(t.code)}" ${t.code === selected ? 'selected' : ''}>${escapeHtml(t.name)}</option>`
        )
        .join('');

    const { modalEl, instance } = showModal({
      title: isEdit ? '编辑配对公式' : '新增配对公式',
      size: 'modal-lg',
      bodyHtml: `
        <div id="pairErr" class="alert alert-danger py-2 small d-none"></div>
        <form id="pairingForm">
          <div class="row g-3 mb-3">
            <div class="col-md-5">
              <label class="form-label small text-secondary">标题 *</label>
              <input name="title" class="form-control cosmic-input" value="${escapeHtml(pairing?.title || '')}" />
            </div>
            <div class="col-md-7">
              <label class="form-label small text-secondary">组合描述 *</label>
              <input name="combination" class="form-control cosmic-input" value="${escapeHtml(pairing?.combination || '')}" />
            </div>
          </div>
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label small text-secondary">关联类型 A *</label>
              <select name="type_a_code" class="form-select cosmic-select">${typeOptions(pairing?.type_a_code)}</select>
            </div>
            <div class="col-md-6">
              <label class="form-label small text-secondary">关联类型 B *</label>
              <select name="type_b_code" class="form-select cosmic-select">${typeOptions(pairing?.type_b_code)}</select>
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label small text-secondary">适配逻辑 *</label>
            <textarea name="logic" class="form-control cosmic-textarea" rows="3">${escapeHtml(pairing?.logic || '')}</textarea>
          </div>
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label small text-secondary">稳定点 *</label>
              <textarea name="stability_points" class="form-control cosmic-textarea" rows="2">${escapeHtml(pairing?.stability_points || '')}</textarea>
            </div>
            <div class="col-md-6">
              <label class="form-label small text-secondary">翻车风险 *</label>
              <textarea name="risks" class="form-control cosmic-textarea" rows="2">${escapeHtml(pairing?.risks || '')}</textarea>
            </div>
          </div>
          <div class="mb-2">
            <label class="form-label small text-secondary">适合类型 *</label>
            <input name="suitable_for" class="form-control cosmic-input" value="${escapeHtml(pairing?.suitable_for || '')}" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">取消</button>
        <button type="button" class="btn btn-cosmic" id="savePairBtn">${isEdit ? '保存修改' : '确认新增'}</button>
      `
    });

    modalEl.querySelector('#savePairBtn').addEventListener('click', async () => {
      const form = modalEl.querySelector('#pairingForm');
      const errEl = modalEl.querySelector('#pairErr');
      errEl.classList.add('d-none');

      const payload = {
        title: form.title.value.trim(),
        combination: form.combination.value.trim(),
        type_a_code: form.type_a_code.value,
        type_b_code: form.type_b_code.value,
        logic: form.logic.value.trim(),
        stability_points: form.stability_points.value.trim(),
        risks: form.risks.value.trim(),
        suitable_for: form.suitable_for.value.trim()
      };

      try {
        if (isEdit) {
          await apiFetch(`/api/admin/pairings/${pairing.id}`, { method: 'PUT', body: payload });
          showToast('配对公式已更新', 'success');
        } else {
          await apiFetch('/api/admin/pairings', { method: 'POST', body: payload });
          showToast('配对公式已新增', 'success');
        }
        instance.hide();
        await renderArticlesAdmin(el);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('d-none');
      }
    });
  }

  el.querySelector('#addArticleBtn').addEventListener('click', () => openArticleModal(null));
  el.querySelectorAll('button[data-edit-article]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const art = articles.find((a) => a.id === Number(btn.getAttribute('data-edit-article')));
      if (art) openArticleModal(art);
    });
  });
  el.querySelectorAll('button[data-del-article]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-article');
      const ok = await showConfirm({ title: '删除文章', message: '确定删除该篇知识库文章吗？', confirmText: '确认删除' });
      if (!ok) return;
      try {
        await apiFetch(`/api/admin/articles/${id}`, { method: 'DELETE' });
        showToast('文章已删除', 'success');
        await renderArticlesAdmin(el);
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });

  el.querySelector('#addPairingBtn').addEventListener('click', () => openPairingModal(null));
  el.querySelectorAll('button[data-edit-pairing]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = pairings.find((item) => item.id === Number(btn.getAttribute('data-edit-pairing')));
      if (p) openPairingModal(p);
    });
  });
  el.querySelectorAll('button[data-del-pairing]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-pairing');
      const ok = await showConfirm({ title: '删除配对公式', message: '确定删除该组配对公式吗？', confirmText: '确认删除' });
      if (!ok) return;
      try {
        await apiFetch(`/api/admin/pairings/${id}`, { method: 'DELETE' });
        showToast('配对公式已删除', 'success');
        await renderArticlesAdmin(el);
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

// ---- 4. Users Management ----
async function renderUsersAdmin(el) {
  const users = await apiFetch('/api/admin/users');

  el.innerHTML = `
    <div class="glass-card p-3 p-md-4">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5 class="fw-bold mb-0">注册用户列表（共 ${users.length} 人）</h5>
      </div>
      <div class="table-responsive">
        <table class="table table-cosmic table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>ID</th>
              <th>用户名</th>
              <th>昵称</th>
              <th>角色</th>
              <th>性别</th>
              <th>测试次数</th>
              <th>注册时间</th>
              <th class="text-end">操作</th>
            </tr>
          </thead>
          <tbody>
            ${users
              .map(
                (u) => `
              <tr>
                <td class="small text-secondary">${u.id}</td>
                <td class="fw-semibold">${escapeHtml(u.username)}</td>
                <td>${escapeHtml(u.nickname || '-')}</td>
                <td>
                  <span class="badge ${u.role === 'admin' ? 'badge-alpha' : 'badge-beta'} rounded-pill">
                    ${u.role === 'admin' ? '管理员' : '普通用户'}
                  </span>
                </td>
                <td class="small text-secondary">${genderLabel(u.gender)}</td>
                <td>${u.test_count}</td>
                <td class="small text-secondary">${escapeHtml(formatDateTime(u.created_at))}</td>
                <td class="text-end">
                  <button type="button" class="btn btn-sm btn-outline-cosmic" data-view-user="${u.id}">查看记录</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  el.querySelectorAll('button[data-view-user]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-view-user');
      try {
        const data = await apiFetch(`/api/admin/users/${id}/records`);
        const u = data.user;
        const recs = data.records || [];

        const recordsHtml =
          recs.length === 0
            ? `<div class="text-secondary small py-3 text-center">该用户暂无测试记录</div>`
            : `
              <div class="table-responsive">
                <table class="table table-cosmic table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>时间</th>
                      <th>人格类型</th>
                      <th>信息素</th>
                      <th>性别</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${recs
                      .map(
                        (r) => `
                      <tr>
                        <td class="small text-secondary">${escapeHtml(formatDateTime(r.created_at))}</td>
                        <td class="fw-semibold">${escapeHtml(r.type_name)}</td>
                        <td class="small">${escapeHtml(r.pheromone)}</td>
                        <td class="small text-secondary">${genderLabel(r.gender)}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            `;

        showModal({
          title: `用户档案：${u.username}`,
          size: 'modal-lg',
          bodyHtml: `
            <div class="p-3 rounded-3 mb-3 small" style="background: rgba(6, 10, 20, 0.55); border: 1px solid var(--border-subtle);">
              <div><strong>昵称：</strong>${escapeHtml(u.nickname || '-')}　<strong>角色：</strong>${u.role === 'admin' ? '管理员' : '普通用户'}　<strong>性别：</strong>${genderLabel(u.gender)}</div>
              <div class="mt-1"><strong>简介：</strong>${escapeHtml(u.bio || '未填写')}</div>
              <div class="mt-1"><strong>注册时间：</strong>${escapeHtml(formatDateTime(u.created_at))}</div>
            </div>
            <h6 class="fw-bold mb-2">测试记录（${recs.length} 条）</h6>
            ${recordsHtml}
          `,
          footerHtml: `<button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">关闭</button>`
        });
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}
