import { apiFetch, escapeHtml, mainTypeMeta } from '../api.js';

export async function renderKnowledge(container, { params }) {
  const activeTab = ['intro', 'types', 'pairings'].includes(params?.tab) ? params.tab : 'intro';

  container.innerHTML = `
    <div class="container py-4 py-lg-5">
      <div class="mb-4">
        <div class="cosmic-badge mb-2">理论知识库</div>
        <h2 class="fw-bold mb-2">ABO宇宙设定与人格理论体系</h2>
        <p class="text-secondary mb-0">系统查阅宇宙世界观、12种人格类型深度解析、类型对比以及6组宇宙级配对公式。</p>
      </div>

      <ul class="nav nav-pills subnav-pills gap-2 mb-4">
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'intro' ? 'active' : ''}" href="/knowledge/intro" data-link>ABO宇宙设定介绍</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'types' ? 'active' : ''}" href="/knowledge/types" data-link>人格类型解析</a>
        </li>
        <li class="nav-item">
          <a class="nav-link ${activeTab === 'pairings' ? 'active' : ''}" href="/knowledge/pairings" data-link>配对公式说明</a>
        </li>
      </ul>

      <div id="knowledgeContent">
        <div class="text-center py-5 text-secondary">
          <div class="spinner-border text-info spinner-border-sm me-2"></div>正在加载知识库内容…
        </div>
      </div>
    </div>
  `;

  const contentEl = container.querySelector('#knowledgeContent');

  try {
    if (activeTab === 'intro') {
      await renderIntroTab(contentEl);
    } else if (activeTab === 'types') {
      await renderTypesTab(contentEl);
    } else {
      await renderPairingsTab(contentEl);
    }
  } catch (err) {
    contentEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
}

async function renderIntroTab(contentEl) {
  const articles = await apiFetch('/api/articles?category=worldview');

  if (!articles || articles.length === 0) {
    contentEl.innerHTML = `<div class="glass-card p-4 text-secondary">暂无世界观设定文章。</div>`;
    return;
  }

  const cards = articles
    .map(
      (a, idx) => `
      <div class="glass-card p-4 p-lg-5 mb-4">
        <div class="d-flex align-items-center gap-2 mb-2">
          <span class="badge badge-beta rounded-pill">档案 0${idx + 1}</span>
          ${a.summary ? `<span class="small text-secondary">${escapeHtml(a.summary)}</span>` : ''}
        </div>
        <h4 class="fw-bold mb-3">${escapeHtml(a.title)}</h4>
        <div class="article-content">${escapeHtml(a.content)}</div>
      </div>
    `
    )
    .join('');

  contentEl.innerHTML = `
    ${cards}
    <div class="glass-card p-4 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
      <div>
        <div class="fw-semibold">准备好探索你的星际人格类型了吗？</div>
        <div class="small text-secondary">也可以先前往「人格类型解析」对比不同子类型的特征差异。</div>
      </div>
      <div class="d-flex gap-2">
        <a href="/knowledge/types" data-link class="btn btn-outline-cosmic btn-sm px-3">浏览12种类型</a>
        <a href="/test" data-link class="btn btn-cosmic btn-sm px-3">开始测试</a>
      </div>
    </div>
  `;
}

async function renderTypesTab(contentEl) {
  const allTypes = await apiFetch('/api/types');
  let filter = 'ALL';
  let compareA = allTypes[0]?.code || '';
  let compareB = allTypes[4]?.code || allTypes[1]?.code || '';

  contentEl.innerHTML = `
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
      <div class="btn-group flex-wrap" role="group" aria-label="按主类型筛选" id="typeFilterGroup">
        <button type="button" class="btn btn-sm btn-outline-cosmic active" data-filter="ALL">全部 (${allTypes.length})</button>
        <button type="button" class="btn btn-sm btn-outline-cosmic" data-filter="Alpha">Alpha (${allTypes.filter((t) => t.main_type === 'Alpha').length})</button>
        <button type="button" class="btn btn-sm btn-outline-cosmic" data-filter="Beta">Beta (${allTypes.filter((t) => t.main_type === 'Beta').length})</button>
        <button type="button" class="btn btn-sm btn-outline-cosmic" data-filter="Omega">Omega (${allTypes.filter((t) => t.main_type === 'Omega').length})</button>
      </div>
      <button type="button" class="btn btn-sm btn-cosmic" id="scrollCompareBtn">跳转到类型对比</button>
    </div>

    <div class="row g-4 mb-5" id="typesGrid"></div>

    <div class="glass-card p-4" id="comparePanel">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
        <div>
          <h4 class="fw-bold mb-1">人格类型对比</h4>
          <p class="small text-secondary mb-0">选择任意两种类型，横向对比信息素、性格特征、鉴定详情与人生课题。</p>
        </div>
      </div>
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <label class="form-label small text-secondary" for="compareSelectA">对比类型 A</label>
          <select id="compareSelectA" class="form-select cosmic-select"></select>
        </div>
        <div class="col-md-6">
          <label class="form-label small text-secondary" for="compareSelectB">对比类型 B</label>
          <select id="compareSelectB" class="form-select cosmic-select"></select>
        </div>
      </div>
      <div class="table-responsive" id="compareTableWrap"></div>
    </div>
  `;

  const gridEl = contentEl.querySelector('#typesGrid');
  const selectA = contentEl.querySelector('#compareSelectA');
  const selectB = contentEl.querySelector('#compareSelectB');
  const compareWrap = contentEl.querySelector('#compareTableWrap');

  const optionsHtml = allTypes
    .map((t) => `<option value="${escapeHtml(t.code)}">${escapeHtml(t.name)}（${escapeHtml(t.pheromone)}）</option>`)
    .join('');
  selectA.innerHTML = optionsHtml;
  selectB.innerHTML = optionsHtml;
  selectA.value = compareA;
  selectB.value = compareB;

  function renderGrid() {
    const filtered = filter === 'ALL' ? allTypes : allTypes.filter((t) => t.main_type === filter);
    gridEl.innerHTML = filtered
      .map((t) => {
        const meta = mainTypeMeta(t.main_type);
        const traitBadges = (t.trait_list || [])
          .map((tr) => `<span class="trait-pill">${escapeHtml(tr)}</span>`)
          .join('');
        return `
          <div class="col-md-6 col-xl-4">
            <div class="glass-card glass-card-hover ${meta.borderClass} h-100 p-4 d-flex flex-column">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                <span class="badge ${meta.badgeClass} rounded-pill">${escapeHtml(t.main_type)}</span>
                <div class="d-flex gap-1">
                  <button type="button" class="btn btn-link btn-sm text-info text-decoration-none p-0 px-1" data-compare-slot="A" data-code="${escapeHtml(t.code)}">设为对比A</button>
                  <button type="button" class="btn btn-link btn-sm text-warning text-decoration-none p-0 px-1" data-compare-slot="B" data-code="${escapeHtml(t.code)}">设为对比B</button>
                </div>
              </div>
              <h5 class="fw-bold mb-1">${escapeHtml(t.name)}</h5>
              <div class="small ${meta.textClass} mb-3">信息素：${escapeHtml(t.pheromone)}</div>
              <div class="d-flex flex-wrap gap-1 mb-3">${traitBadges}</div>
              <p class="small text-secondary mb-3">${escapeHtml(t.description)}</p>
              <div class="life-lesson-box mt-auto py-2 px-3">
                <div class="small text-secondary">人生课题</div>
                <div class="small fw-semibold text-light">${escapeHtml(t.life_lesson)}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderCompare() {
    const a = allTypes.find((t) => t.code === compareA);
    const b = allTypes.find((t) => t.code === compareB);
    if (!a || !b) return;
    const metaA = mainTypeMeta(a.main_type);
    const metaB = mainTypeMeta(b.main_type);
    compareWrap.innerHTML = `
      <table class="table table-cosmic align-middle mb-0">
        <thead>
          <tr>
            <th style="width: 110px;">维度</th>
            <th class="${metaA.textClass}" style="width: 44%;">${escapeHtml(a.name)}</th>
            <th class="${metaB.textClass}" style="width: 44%;">${escapeHtml(b.name)}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="text-secondary small">主类型</td>
            <td><span class="badge ${metaA.badgeClass} rounded-pill">${escapeHtml(a.main_type)}</span></td>
            <td><span class="badge ${metaB.badgeClass} rounded-pill">${escapeHtml(b.main_type)}</span></td>
          </tr>
          <tr>
            <td class="text-secondary small">信息素</td>
            <td class="fw-semibold">${escapeHtml(a.pheromone)}</td>
            <td class="fw-semibold">${escapeHtml(b.pheromone)}</td>
          </tr>
          <tr>
            <td class="text-secondary small">性格特征</td>
            <td>${escapeHtml(a.traits)}</td>
            <td>${escapeHtml(b.traits)}</td>
          </tr>
          <tr>
            <td class="text-secondary small">鉴定详情</td>
            <td class="small text-secondary">${escapeHtml(a.description)}</td>
            <td class="small text-secondary">${escapeHtml(b.description)}</td>
          </tr>
          <tr>
            <td class="text-secondary small">人生课题</td>
            <td class="small fw-semibold">${escapeHtml(a.life_lesson)}</td>
            <td class="small fw-semibold">${escapeHtml(b.life_lesson)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  contentEl.querySelector('#typeFilterGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    filter = btn.getAttribute('data-filter');
    contentEl.querySelectorAll('#typeFilterGroup button').forEach((b) => b.classList.toggle('active', b === btn));
    renderGrid();
  });

  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-compare-slot]');
    if (!btn) return;
    const slot = btn.getAttribute('data-compare-slot');
    const code = btn.getAttribute('data-code');
    if (slot === 'A') {
      compareA = code;
      selectA.value = code;
    } else {
      compareB = code;
      selectB.value = code;
    }
    renderCompare();
    contentEl.querySelector('#comparePanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  selectA.addEventListener('change', () => {
    compareA = selectA.value;
    renderCompare();
  });
  selectB.addEventListener('change', () => {
    compareB = selectB.value;
    renderCompare();
  });
  contentEl.querySelector('#scrollCompareBtn').addEventListener('click', () => {
    contentEl.querySelector('#comparePanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  renderGrid();
  renderCompare();
}

async function renderPairingsTab(contentEl) {
  const data = await apiFetch('/api/pairings');
  const principles = data?.principles || [];
  const pairings = data?.pairings || [];

  const principlesHtml = principles
    .map(
      (p) => `
      <div class="glass-card p-4 p-lg-5 mb-4 border-beta">
        <div class="d-flex align-items-center gap-2 mb-2">
          <span class="badge badge-beta rounded-pill">底层原则</span>
          ${p.summary ? `<span class="small text-secondary">${escapeHtml(p.summary)}</span>` : ''}
        </div>
        <h4 class="fw-bold mb-3">${escapeHtml(p.title)}</h4>
        <div class="article-content">${escapeHtml(p.content)}</div>
      </div>
    `
    )
    .join('');

  const pairingsHtml = pairings
    .map(
      (p) => `
      <div class="col-lg-6">
        <div class="glass-card glass-card-hover h-100 p-4 d-flex flex-column">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
            <h5 class="fw-bold mb-0">${escapeHtml(p.title)}</h5>
            <span class="badge badge-omega rounded-pill">宇宙级公式</span>
          </div>
          <div class="small text-beta mb-3">${escapeHtml(p.combination)}</div>
          <div class="mb-3">
            <div class="pairing-meta-label">适配逻辑</div>
            <p class="small text-secondary mb-0">${escapeHtml(p.logic)}</p>
          </div>
          <div class="row g-3 mt-auto">
            <div class="col-sm-6">
              <div class="p-3 rounded-3 h-100" style="background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.2);">
                <div class="pairing-meta-label text-beta">稳定点</div>
                <div class="small">${escapeHtml(p.stability_points)}</div>
              </div>
            </div>
            <div class="col-sm-6">
              <div class="p-3 rounded-3 h-100" style="background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.22);">
                <div class="pairing-meta-label text-alpha">翻车风险</div>
                <div class="small">${escapeHtml(p.risks)}</div>
              </div>
            </div>
          </div>
          <div class="mt-3 pt-3 border-top border-secondary border-opacity-25 small">
            <span class="text-secondary">适合类型：</span>
            <span class="fw-semibold text-light">${escapeHtml(p.suitable_for)}</span>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  contentEl.innerHTML = `
    ${principlesHtml}
    <h4 class="fw-bold mb-3">${pairings.length}组宇宙级配对公式</h4>
    <div class="row g-4">${pairingsHtml}</div>
  `;
}
