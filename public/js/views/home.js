import { apiFetch, escapeHtml, mainTypeMeta, state } from '../api.js';

export async function renderHome(container) {
  let overview = {
    stats: { types: 12, questions: 20, pairings: 6, articles: 5 },
    featuredTypes: []
  };

  try {
    overview = await apiFetch('/api/overview');
  } catch {
    // Keep graceful default counters
  }

  const userBar = state.user
    ? `
      <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
        <div>
          <div class="fw-semibold text-light">欢迎回来，${escapeHtml(state.user.nickname || state.user.username)}</div>
          <div class="small text-secondary">你可以在用户中心查看历史测试记录与完整人格档案。</div>
        </div>
        <div class="d-flex gap-2">
          <a href="/user/history" data-link class="btn btn-outline-cosmic btn-sm px-3">查看测试历史</a>
          <a href="/test" data-link class="btn btn-cosmic btn-sm px-3">再次测试</a>
        </div>
      </div>
    `
    : `
      <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
        <div>
          <div class="fw-semibold text-light">保存你的星际人格档案</div>
          <div class="small text-secondary">注册或登录账户，即可保存每次测试结果并随时回看历史报告。</div>
        </div>
        <div class="d-flex gap-2">
          <a href="/auth?mode=login" data-link class="btn btn-outline-cosmic btn-sm px-3">登录账户</a>
          <a href="/auth?mode=register" data-link class="btn btn-cosmic btn-sm px-3">立即注册</a>
        </div>
      </div>
    `;

  const featuredCards = (overview.featuredTypes || [])
    .map((t) => {
      const meta = mainTypeMeta(t.main_type);
      const traitBadges = (t.trait_list || [])
        .map((tr) => `<span class="trait-pill">${escapeHtml(tr)}</span>`)
        .join('');
      const orbClass = `pheromone-orb-${t.main_type.toLowerCase()}`;
      return `
        <div class="col-md-4">
          <div class="glass-card glass-card-hover ${meta.borderClass} h-100 p-4 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="badge ${meta.badgeClass} rounded-pill px-2 py-1">${escapeHtml(t.main_type)}</span>
              <span class="pheromone-orb pheromone-orb-sm ${orbClass}" aria-hidden="true"></span>
            </div>
            <h5 class="fw-bold mb-1">${escapeHtml(t.name)}</h5>
            <div class="small ${meta.textClass} mb-3">信息素：${escapeHtml(t.pheromone)}</div>
            <div class="d-flex flex-wrap gap-1 mb-3">${traitBadges}</div>
            <p class="small text-secondary mb-0 mt-auto">人生课题：${escapeHtml(t.life_lesson)}</p>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <section class="hero-section">
      <div class="container">
        <div class="row align-items-center g-4">
          <div class="col-lg-8">
            <div class="cosmic-badge mb-3">
              <span>多文明生存策略人格评测</span>
            </div>
            <h1 class="hero-title mb-3">你在宇宙文明中的<br/>生存策略人格</h1>
            <p class="hero-subtitle mb-4">
              假设你生活在一个多文明并存的宇宙社会，你在权力、自由、系统与情感之间的每一次选择，都会揭示你的核心生存策略人格，并映射为对应的ABO信息素类型。完成 ${overview.stats.questions} 道星际情境题，解锁 ${overview.stats.types} 种人格档案与 ${overview.stats.pairings} 组宇宙级配对公式。
            </p>
            <div class="d-flex flex-wrap gap-3">
              <a href="/test" data-link class="btn btn-cosmic btn-lg px-4">开始测试</a>
              <a href="/knowledge/intro" data-link class="btn btn-outline-cosmic btn-lg px-4">探索理论知识库</a>
            </div>
          </div>
          <div class="col-lg-4">
            <div class="glass-card p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <span class="hud-kicker">STARFIELD ARCHIVE // ABO-12</span>
                <span class="hud-status-dot" aria-hidden="true"></span>
              </div>
              <div class="row g-3 text-center">
                <div class="col-4">
                  <div class="stat-value text-alpha">${overview.stats.types}</div>
                  <div class="small text-secondary">人格子类型</div>
                </div>
                <div class="col-4">
                  <div class="stat-value text-beta">${overview.stats.questions}</div>
                  <div class="small text-secondary">测试题目</div>
                </div>
                <div class="col-4">
                  <div class="stat-value text-omega">${overview.stats.pairings}</div>
                  <div class="small text-secondary">配对公式</div>
                </div>
              </div>
              <div class="hud-divider my-3"></div>
              <div class="small text-secondary">
                定位为类似MBTI的趣味与科普性质人格测试，聚焦性格倾向、社交风格、领导力、决策方式与情感表达。
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="pb-5">
      <div class="container">
        <div class="row g-4 mb-5">
          <div class="col-md-4">
            <div class="glass-card glass-card-hover p-4 h-100 border-alpha">
              <h5 class="fw-bold text-alpha mb-2">Alpha · 主导与探索</h5>
              <p class="small text-secondary mb-0">
                涵盖A选项（Dominant Alpha：秩序、主导、决策与控制）与B选项（Exploratory Alpha：探索、创新、冒险与高能量），自带中心引力与强行动力。
              </p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="glass-card glass-card-hover p-4 h-100 border-beta">
              <h5 class="fw-bold text-beta mb-2">Beta · 系统与稳定</h5>
              <p class="small text-secondary mb-0">
                对应C选项倾向，象征文明的后台与地基。重视系统思维、逻辑优化、抗波动与长期主义，在关系与协作中保持清晰边界与稳定输出。
              </p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="glass-card glass-card-hover p-4 h-100 border-omega">
              <h5 class="fw-bold text-omega mb-2">Omega · 连接与共情</h5>
              <p class="small text-secondary mb-0">
                对应D选项倾向，聚焦情绪连接、社群协作、纯粹信任与深度链接。以高共情与情感温度滋养环境，提供关系中的安全感与意义感。
              </p>
            </div>
          </div>
        </div>

        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-3 gap-2">
          <div>
            <h3 class="fw-bold mb-1">人格类型代表一览</h3>
            <p class="text-secondary small mb-0">严格遵循ABO宇宙人格设定，点击右侧查看全部12种类型及对比功能。</p>
          </div>
          <a href="/knowledge/types" data-link class="btn btn-outline-cosmic btn-sm px-3">浏览全部类型</a>
        </div>
        <div class="row g-4 mb-5">${featuredCards}</div>

        <div class="row g-4 mb-5">
          <div class="col-md-4">
            <div class="glass-card p-4 h-100">
              <div class="text-beta fw-semibold small mb-2">01 · 情境驱动</div>
              <h6 class="fw-bold mb-2">多维星际决策问卷</h6>
              <p class="small text-secondary mb-0">20道宇宙文明情境题，支持随时返回修改答案，实时展示答题进度，完成后即时计算结果。</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="glass-card p-4 h-100">
              <div class="text-omega fw-semibold small mb-2">02 · 忠于设定</div>
              <h6 class="fw-bold mb-2">完整报告与配对公式</h6>
              <p class="small text-secondary mb-0">准确呈现信息素名称、性格特征标签、鉴定详情、人生课题与匹配的宇宙级配对建议。</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="glass-card p-4 h-100">
              <div class="text-alpha fw-semibold small mb-2">03 · 自我探索</div>
              <h6 class="fw-bold mb-2">历史档案与后台维护</h6>
              <p class="small text-secondary mb-0">登录即可保存测试记录并回看完整报告；后台管理系统支持实时维护设定、题目与知识库。</p>
            </div>
          </div>
        </div>

        <div class="glass-card p-4">${userBar}</div>
      </div>
    </section>
  `;
}
