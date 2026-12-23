import {
  apiFetch,
  escapeHtml,
  formatDateTime,
  genderLabel,
  getPendingReport,
  mainTypeMeta,
  savePendingReport,
  showModal,
  showToast,
  state
} from '../api.js';
import { navigate } from '../router.js';

export async function renderReport(container, { params }) {
  const reportId = params?.id;
  const isPreview = reportId === 'preview';

  container.innerHTML = `
    <div class="container py-5 text-center text-secondary">
      <div class="spinner-border text-info spinner-border-sm me-2"></div>正在生成人格分析报告…
    </div>
  `;

  let report = null;
  let pendingData = null;
  let isSaved = !isPreview;
  let createdAt = null;

  if (isPreview) {
    pendingData = getPendingReport();
    if (!pendingData?.report) {
      container.innerHTML = `
        <div class="container py-5 text-center">
          <div class="glass-card p-5 mx-auto" style="max-width: 560px;">
            <h4 class="fw-bold mb-3">暂无待查看的测试报告</h4>
            <p class="text-secondary mb-4">请先完成20道测试题目，生成属于你的ABO宇宙人格分析报告。</p>
            <a href="/test" data-link class="btn btn-cosmic px-4">前往测试</a>
          </div>
        </div>
      `;
      return;
    }
    report = pendingData.report;
    isSaved = Boolean(pendingData.savedRecordId);
  } else {
    if (!state.user) {
      container.innerHTML = `
        <div class="container py-5 text-center">
          <div class="glass-card p-5 mx-auto" style="max-width: 560px;">
            <h4 class="fw-bold mb-3">请先登录查看历史报告</h4>
            <p class="text-secondary mb-4">个人测试记录受账户保护，请登录后访问。</p>
            <a href="/auth?mode=login&next=${encodeURIComponent(`/report/${reportId}`)}" data-link class="btn btn-cosmic px-4">前往登录</a>
          </div>
        </div>
      `;
      return;
    }
    try {
      report = await apiFetch(`/api/test/records/${encodeURIComponent(reportId)}`);
      createdAt = report.created_at;
    } catch (err) {
      container.innerHTML = `
        <div class="container py-5 text-center">
          <div class="glass-card p-5 mx-auto" style="max-width: 560px;">
            <h4 class="fw-bold mb-3">无法读取报告</h4>
            <p class="text-secondary mb-4">${escapeHtml(err.message)}</p>
            <a href="/user/history" data-link class="btn btn-outline-cosmic px-4">返回测试历史</a>
          </div>
        </div>
      `;
      return;
    }
  }

  const type = report.type;
  const meta = mainTypeMeta(type.main_type);
  const traits = (type.trait_list || [])
    .map((tr) => `<span class="trait-pill">${escapeHtml(tr)}</span>`)
    .join('');
  const pairingsInfo = report.pairings || { isFallback: false, note: '', items: [] };
  const counts = report.counts || { A: 0, B: 0, C: 0, D: 0 };

  const pairingsHtml = (pairingsInfo.items || [])
    .map(
      (p) => `
      <div class="col-lg-6">
        <div class="glass-card h-100 p-4 d-flex flex-column">
          <h5 class="fw-bold mb-1">${escapeHtml(p.title)}</h5>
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

  container.innerHTML = `
    <div class="container py-4 py-lg-5">
      <div class="mx-auto" style="max-width: 980px;">
        <div class="glass-card report-hero ${meta.borderClass} p-4 p-lg-5 mb-4">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <span class="badge ${meta.badgeClass} rounded-pill px-3 py-2">${escapeHtml(type.main_type)}</span>
              <span class="badge bg-dark border border-secondary border-opacity-50 rounded-pill px-3 py-2">性别：${genderLabel(report.gender)}</span>
              ${isSaved ? `<span class="badge text-bg-success rounded-pill px-3 py-2">已保存至账户</span>` : `<span class="badge text-bg-secondary rounded-pill px-3 py-2">未保存预览</span>`}
            </div>
            <div class="d-flex align-items-center gap-3">
              <span class="hud-kicker d-none d-md-inline">DOSSIER // VERIFIED</span>
              ${createdAt ? `<div class="small text-secondary">测试时间：${escapeHtml(formatDateTime(createdAt))}</div>` : ''}
            </div>
          </div>

          <div class="d-flex align-items-center gap-3 gap-md-4 mb-3">
            <div class="pheromone-orb pheromone-orb-lg pheromone-orb-${escapeHtml(type.main_type.toLowerCase())}" aria-hidden="true"></div>
            <div>
              <h1 class="fw-bold display-5 mb-1">${escapeHtml(type.name)}</h1>
              <div class="fs-5 ${meta.textClass}">信息素：${escapeHtml(type.pheromone)}</div>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 mb-4">${traits}</div>

          <div class="hud-subpanel p-3 mb-4">
            <div class="small text-secondary mb-2">作答倾向分布（文字摘要 · 主导倾向：${escapeHtml(report.tendency_label || report.main_type)}）</div>
            <div class="d-flex flex-wrap gap-3 small">
              <span>A（Alpha）：<strong class="text-alpha">${counts.A || 0}</strong> 题</span>
              <span>B（Exploratory Alpha）：<strong class="text-alpha">${counts.B || 0}</strong> 题</span>
              <span>C（Beta）：<strong class="text-beta">${counts.C || 0}</strong> 题</span>
              <span>D（Omega）：<strong class="text-omega">${counts.D || 0}</strong> 题</span>
            </div>
          </div>

          <div class="mb-4">
            <h5 class="fw-bold mb-2">鉴定详情</h5>
            <p class="text-light mb-0" style="line-height: 1.9;">${escapeHtml(type.description)}</p>
          </div>

          <div class="life-lesson-box mb-4">
            <div class="small text-omega fw-semibold mb-1">人生课题</div>
            <div class="fs-6 fw-bold text-light">${escapeHtml(type.life_lesson)}</div>
          </div>

          <div class="d-flex flex-wrap gap-2 pt-2">
            ${
              isPreview
                ? `<button type="button" id="saveResultBtn" class="btn btn-cosmic px-4" ${isSaved ? 'disabled' : ''}>${isSaved ? '已保存结果' : '保存测试结果'}</button>`
                : `<a href="/user/history" data-link class="btn btn-outline-cosmic px-4">返回测试历史</a>`
            }
            <button type="button" id="copySummaryBtn" class="btn btn-outline-cosmic px-4">复制结果摘要</button>
            <a href="/test" data-link class="btn btn-outline-cosmic px-4">重新测试</a>
            <a href="/knowledge/types" data-link class="btn btn-link text-info text-decoration-none ms-sm-auto">对比其他类型 →</a>
          </div>
        </div>

        <div class="mb-3">
          <h3 class="fw-bold mb-1">适配配对建议</h3>
          <p class="small text-secondary mb-0">
            ${pairingsInfo.isFallback ? escapeHtml(pairingsInfo.note) : `从宇宙级配对公式中为你匹配包含「${escapeHtml(type.name)}」的官方组合。`}
          </p>
        </div>
        <div class="row g-4">${pairingsHtml}</div>
      </div>
    </div>
  `;

  const saveBtn = container.querySelector('#saveResultBtn');
  if (saveBtn && !isSaved) {
    saveBtn.addEventListener('click', async () => {
      if (!state.user) {
        const { modalEl, instance } = showModal({
          title: '需要登录账户',
          bodyHtml: `<p class="mb-0">请先登录后再保存测试结果。登录后系统会自动带你返回当前报告页面，无需重新答题。</p>`,
          footerHtml: `
            <button type="button" class="btn btn-outline-cosmic" data-bs-dismiss="modal">暂不登录</button>
            <button type="button" class="btn btn-cosmic" id="goLoginFromModal">前往登录 / 注册</button>
          `
        });
        modalEl.querySelector('#goLoginFromModal').addEventListener('click', () => {
          instance.hide();
          navigate('/auth?mode=login&next=/report/preview');
        });
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = '正在保存…';
      try {
        const saved = await apiFetch('/api/test/records', {
          method: 'POST',
          body: pendingData.payload
        });
        const newId = saved?.record?.id;
        savePendingReport({
          ...pendingData,
          savedRecordId: newId
        });
        showToast('测试结果已成功保存至你的账户', 'success');
        navigate(`/report/${newId}`, { replace: true });
      } catch (err) {
        saveBtn.disabled = false;
        saveBtn.textContent = '保存测试结果';
        showToast(err.message, 'danger');
      }
    });
  }

  container.querySelector('#copySummaryBtn').addEventListener('click', async () => {
    const summaryText = [
      `【ABO宇宙人格测试报告】`,
      `人格类型：${type.name}（${type.main_type}）`,
      `信息素：${type.pheromone}`,
      `性格特征：${type.traits}`,
      `鉴定详情：${type.description}`,
      `人生课题：${type.life_lesson}`,
      pairingsInfo.items?.length
        ? `适配配对参考：${pairingsInfo.items.map((p) => p.title).join('、')}`
        : ''
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = summaryText;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast('结果摘要已复制到剪贴板', 'success');
    } catch {
      showToast('复制失败，请手动选择文本复制', 'warning');
    }
  });
}
