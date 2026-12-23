import { apiFetch, escapeHtml, savePendingReport, showToast, state } from '../api.js';
import { navigate } from '../router.js';

export async function renderTest(container) {
  container.innerHTML = `
    <div class="container py-5 text-center text-secondary">
      <div class="spinner-border text-info spinner-border-sm me-2"></div>正在加载测试题库…
    </div>
  `;

  let questions = [];
  try {
    questions = await apiFetch('/api/questions');
  } catch (err) {
    container.innerHTML = `
      <div class="container py-5">
        <div class="alert alert-danger">${escapeHtml(err.message)}</div>
      </div>
    `;
    return;
  }

  if (!questions || questions.length === 0) {
    container.innerHTML = `
      <div class="container py-5">
        <div class="glass-card p-5 text-center text-secondary">题库暂无可用题目，请联系管理员。</div>
      </div>
    `;
    return;
  }

  let phase = 'intro'; // 'intro' | 'quiz'
  let gender = state.user?.gender === 'male' || state.user?.gender === 'female' ? state.user.gender : '';
  let currentIndex = 0;
  const answers = new Map(); // questionId -> 'A'|'B'|'C'|'D'

  function renderIntro() {
    container.innerHTML = `
      <div class="container py-4 py-lg-5">
        <div class="glass-card p-4 p-lg-5 mx-auto" style="max-width: 760px;">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div class="cosmic-badge">生存策略人格测试 · 共 ${questions.length} 题</div>
            <span class="hud-kicker">PROTOCOL // 20-SCENARIO SCAN</span>
          </div>
          <h2 class="fw-bold mb-3">你在宇宙文明中的生存策略人格</h2>
          <p class="text-secondary fs-6 mb-4">
            假设你生活在一个多文明并存的宇宙社会，你的选择会暴露你的核心生存策略人格，并映射成ABO信息素类型。
          </p>

          <div class="p-3 p-md-4 rounded-3 mb-4" style="background: rgba(6, 10, 20, 0.55); border: 1px solid var(--border-subtle);">
            <div class="fw-semibold mb-2">第一步：选择性别维度（用于映射12种子类型）</div>
            <p class="small text-secondary mb-3">测试结果会结合主类型倾向与性别维度，匹配为对应的具体人格子类型。</p>
            <div class="row g-3" id="genderChoices">
              <div class="col-6">
                <div class="gender-choice-card text-center ${gender === 'male' ? 'selected' : ''}" data-gender="male" role="button" tabindex="0">
                  <div class="fs-5 fw-bold mb-1">男</div>
                  <div class="small text-secondary">用于子类型映射</div>
                </div>
              </div>
              <div class="col-6">
                <div class="gender-choice-card text-center ${gender === 'female' ? 'selected' : ''}" data-gender="female" role="button" tabindex="0">
                  <div class="fs-5 fw-bold mb-1">女</div>
                  <div class="small text-secondary">用于子类型映射</div>
                </div>
              </div>
            </div>
            <div id="genderError" class="small text-danger mt-2 d-none">请先选择性别后再开始测试。</div>
          </div>

          <div class="small text-secondary mb-4">
            答题提示：每题包含 A/B/C/D 四个选项；作答期间可随时返回修改已答题目，完成全部 ${questions.length} 道题目后即可提交查看报告。
          </div>

          <div class="d-flex flex-wrap gap-3">
            <button type="button" id="startQuizBtn" class="btn btn-cosmic btn-lg px-4">进入测试</button>
            <a href="/knowledge/intro" data-link class="btn btn-outline-cosmic btn-lg px-4">先看设定介绍</a>
          </div>
        </div>
      </div>
    `;

    const genderCards = container.querySelectorAll('#genderChoices .gender-choice-card');
    genderCards.forEach((card) => {
      const select = () => {
        gender = card.getAttribute('data-gender');
        genderCards.forEach((c) => c.classList.toggle('selected', c === card));
        container.querySelector('#genderError').classList.add('d-none');
      };
      card.addEventListener('click', select);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
    });

    container.querySelector('#startQuizBtn').addEventListener('click', () => {
      if (!gender) {
        container.querySelector('#genderError').classList.remove('d-none');
        return;
      }
      phase = 'quiz';
      renderQuiz();
    });
  }

  function renderQuiz() {
    const q = questions[currentIndex];
    const total = questions.length;
    const answeredCount = answers.size;
    const pct = Math.round((answeredCount / total) * 100);
    const chosen = answers.get(q.id) || '';
    const isLast = currentIndex === total - 1;

    const options = [
      { key: 'A', text: q.option_a },
      { key: 'B', text: q.option_b },
      { key: 'C', text: q.option_c },
      { key: 'D', text: q.option_d }
    ];

    const dotsHtml = questions
      .map((item, idx) => {
        const cls = ['q-dot'];
        if (idx === currentIndex) cls.push('current');
        else if (answers.has(item.id)) cls.push('answered');
        return `<button type="button" class="${cls.join(' ')}" data-jump="${idx}" title="第 ${idx + 1} 题">${idx + 1}</button>`;
      })
      .join('');

    container.innerHTML = `
      <div class="container py-4 py-lg-5">
        <div class="mx-auto" style="max-width: 820px;">
          <div class="d-flex flex-column flex-sm-row justify-content-sm-between align-items-sm-center gap-1 mb-2 small text-secondary">
            <span>你在宇宙文明中的生存策略人格（性别：${gender === 'male' ? '男' : '女'}）</span>
            <span class="text-nowrap">已完成 <strong class="text-light">${answeredCount}</strong> / ${total} 题（${pct}%）</span>
          </div>
          <div class="progress liquid-progress mb-4">
            <div class="progress-bar" role="progressbar" style="width: ${pct}%;"></div>
          </div>

          <div class="glass-card p-4 p-lg-5 mb-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="badge badge-beta rounded-pill">题目 ${currentIndex + 1} / ${total}</span>
              <button type="button" id="backToIntroBtn" class="btn btn-link btn-sm text-secondary text-decoration-none p-0">修改性别</button>
            </div>
            <h3 class="fw-bold mb-4">${escapeHtml(q.prompt)}</h3>

            <div class="d-flex flex-column gap-3" id="optionsWrap">
              ${options
                .map(
                  (opt) => `
                <button type="button" class="option-card ${chosen === opt.key ? 'selected' : ''}" data-option="${opt.key}">
                  <span class="option-letter">${opt.key}</span>
                  <span class="pt-1">${escapeHtml(opt.text)}</span>
                </button>
              `
                )
                .join('')}
            </div>

            <div class="d-flex justify-content-between align-items-center gap-2 mt-4 pt-3 border-top border-secondary border-opacity-25">
              <button type="button" id="prevBtn" class="btn btn-outline-cosmic px-4" ${currentIndex === 0 ? 'disabled' : ''}>上一题</button>
              <div class="d-flex gap-2">
                ${
                  !isLast
                    ? `<button type="button" id="nextBtn" class="btn btn-cosmic px-4">下一题</button>`
                    : `<button type="button" id="submitTestBtn" class="btn btn-cosmic px-4">提交测试</button>`
                }
              </div>
            </div>
          </div>

          <div class="glass-card p-3 p-md-4">
            <div class="d-flex justify-content-between align-items-center mb-2 small text-secondary">
              <span>题号导航（点击可返回修改已答题目）</span>
              ${answeredCount === total ? `<button type="button" id="quickSubmitBtn" class="btn btn-sm btn-cosmic py-0 px-3">全部已完成，立即提交</button>` : ''}
            </div>
            <div class="d-flex flex-wrap gap-2" id="qDotsWrap">${dotsHtml}</div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#backToIntroBtn').addEventListener('click', () => {
      phase = 'intro';
      renderIntro();
    });

    container.querySelector('#optionsWrap').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-option]');
      if (!btn) return;
      const opt = btn.getAttribute('data-option');
      answers.set(q.id, opt);

      if (currentIndex < total - 1) {
        currentIndex += 1;
      }
      renderQuiz();
    });

    container.querySelector('#prevBtn').addEventListener('click', () => {
      if (currentIndex > 0) {
        currentIndex -= 1;
        renderQuiz();
      }
    });

    const nextBtn = container.querySelector('#nextBtn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (!answers.has(q.id)) {
          showToast('请先选择当前题目的答案', 'warning');
          return;
        }
        if (currentIndex < total - 1) {
          currentIndex += 1;
          renderQuiz();
        }
      });
    }

    container.querySelector('#qDotsWrap').addEventListener('click', (e) => {
      const dot = e.target.closest('button[data-jump]');
      if (!dot) return;
      currentIndex = Number(dot.getAttribute('data-jump'));
      renderQuiz();
    });

    const submitHandler = async () => {
      const firstUnanswered = questions.findIndex((item) => !answers.has(item.id));
      if (firstUnanswered !== -1) {
        showToast('请完成所有题目后再提交测试', 'warning');
        currentIndex = firstUnanswered;
        renderQuiz();
        return;
      }

      const payload = {
        gender,
        answers: questions.map((item) => ({
          questionId: item.id,
          option: answers.get(item.id)
        }))
      };

      try {
        const result = await apiFetch('/api/test/evaluate', {
          method: 'POST',
          body: payload
        });
        savePendingReport({
          payload,
          report: result,
          savedRecordId: null
        });
        navigate('/report/preview');
      } catch (err) {
        showToast(err.message, 'danger');
      }
    };

    container.querySelector('#submitTestBtn')?.addEventListener('click', submitHandler);
    container.querySelector('#quickSubmitBtn')?.addEventListener('click', submitHandler);
  }

  if (phase === 'intro') renderIntro();
  else renderQuiz();
}
