'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { createApp } = require('../src/app');
const { evaluateTest } = require('../src/services/scoring');

function createTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'abo-test-'));
  const dbPath = path.join(tmpDir, 'abo.db');
  const app = createApp({ dbPath });
  const server = http.createServer(app);

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      const baseUrl = `http://127.0.0.1:${port}`;
      resolve({
        app,
        db: app.locals.db,
        baseUrl,
        async close() {
          await new Promise((r) => server.close(r));
          app.locals.db.close();
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      });
    });
  });
}

async function reqJson(baseUrl, pathname, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  const setCookie = res.headers.get('set-cookie');
  const nextCookie = setCookie ? setCookie.split(';')[0] : null;
  return { status: res.status, data, cookie: nextCookie };
}

function buildAnswers(questions, optionFn) {
  return questions.map((q, idx) => ({
    questionId: q.id,
    option: typeof optionFn === 'function' ? optionFn(idx) : optionFn
  }));
}

test('seed data integrity and verbatim PRD content', async () => {
  const srv = await createTestServer();
  try {
    const typesRes = await reqJson(srv.baseUrl, '/api/types');
    assert.equal(typesRes.status, 200);
    assert.equal(typesRes.data.data.length, 12);

    const alphaMM = typesRes.data.data.find((t) => t.code === 'male_male_alpha');
    assert.equal(alphaMM.name, '男·男Alpha');
    assert.equal(alphaMM.pheromone, '恒星核心等离子体');
    assert.equal(alphaMM.life_lesson, '学会让权力不只用于统治，也用于滋养。');

    const omegaMM = typesRes.data.data.find((t) => t.code === 'male_male_omega');
    assert.equal(omegaMM.pheromone, '星际棉花糖彗尾');

    const qRes = await reqJson(srv.baseUrl, '/api/questions');
    assert.equal(qRes.data.data.length, 20);
    assert.equal(qRes.data.data[11].option_d, '情感与共鉴');

    const pRes = await reqJson(srv.baseUrl, '/api/pairings');
    assert.equal(pRes.data.data.pairings.length, 6);
    assert.equal(pRes.data.data.pairings[0].title, '配对一：帝王×母星');
    assert.ok(pRes.data.data.principles.length >= 1);

    const aRes = await reqJson(srv.baseUrl, '/api/articles?category=worldview');
    assert.ok(aRes.data.data.length >= 4);

    // Filter by main_type
    const betaRes = await reqJson(srv.baseUrl, '/api/types?main_type=Beta');
    assert.equal(betaRes.data.data.length, 4);
  } finally {
    await srv.close();
  }
});

test('scoring engine reaches all 12 subtypes and enforces completeness', async () => {
  const srv = await createTestServer();
  try {
    const questions = srv.db.prepare('SELECT * FROM questions ORDER BY sort_order ASC').all();
    const types = srv.db.prepare('SELECT * FROM personality_types ORDER BY sort_order ASC').all();
    const pairings = srv.db.prepare('SELECT * FROM pairings ORDER BY sort_order ASC').all();

    // Incomplete submission throws expected Chinese message
    assert.throws(
      () =>
        evaluateTest({
          gender: 'male',
          answers: buildAnswers(questions.slice(0, 19), 'A'),
          questions,
          types,
          pairings
        }),
      /请完成所有题目后再提交测试/
    );

    const cases = [
      // Alpha
      ['male', (i) => (i < 12 ? 'A' : 'B'), 'male_male_alpha'],
      ['male', (i) => (i < 12 ? 'A' : 'C'), 'male_female_alpha'],
      ['female', (i) => (i < 12 ? 'A' : 'C'), 'female_female_alpha'],
      ['female', (i) => (i < 12 ? 'B' : 'A'), 'female_male_alpha'],
      // Beta
      ['male', (i) => (i < 12 ? 'C' : 'A'), 'male_male_beta'],
      ['male', (i) => (i < 12 ? 'C' : 'D'), 'male_female_beta'],
      ['female', (i) => (i < 12 ? 'C' : 'A'), 'female_female_beta'],
      ['female', (i) => (i < 12 ? 'C' : 'D'), 'female_male_beta'],
      // Omega
      ['female', (i) => (i < 12 ? 'D' : 'C'), 'female_female_omega'],
      ['female', (i) => (i < 12 ? 'D' : 'A'), 'female_male_omega'],
      ['male', (i) => (i < 12 ? 'D' : 'C'), 'male_female_omega'],
      ['male', (i) => (i < 12 ? 'D' : 'A'), 'male_male_omega']
    ];

    const seen = new Set();
    for (const [gender, fn, expectedCode] of cases) {
      const res = evaluateTest({
        gender,
        answers: buildAnswers(questions, fn),
        questions,
        types,
        pairings
      });
      assert.equal(res.type.code, expectedCode, `Expected ${expectedCode} for gender=${gender}`);
      assert.ok(res.pairings.items.length >= 1, `Expected pairing suggestions for ${expectedCode}`);
      seen.add(res.type.code);
    }
    assert.equal(seen.size, 12);

    // Fallback check for 女·女Alpha (not directly in the 6 official formulas)
    const ffa = evaluateTest({
      gender: 'female',
      answers: buildAnswers(questions, (i) => (i < 12 ? 'A' : 'C')),
      questions,
      types,
      pairings
    });
    assert.equal(ffa.pairings.isFallback, true);
  } finally {
    await srv.close();
  }
});

test('auth, user center, test records lifecycle and boundary errors', async () => {
  const srv = await createTestServer();
  try {
    const questions = (await reqJson(srv.baseUrl, '/api/questions')).data.data;
    const sampleAnswers = buildAnswers(questions, (i) => (i < 14 ? 'A' : 'D'));

    // Unauthenticated save blocked
    const unauthSave = await reqJson(srv.baseUrl, '/api/test/records', {
      method: 'POST',
      body: { gender: 'male', answers: sampleAnswers }
    });
    assert.equal(unauthSave.status, 401);
    assert.equal(unauthSave.data.error, '请先登录后再保存测试结果');

    // Register
    const reg = await reqJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { username: 'pilot1', password: 'password123', nickname: '星航员' }
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.cookie);

    // Duplicate register rejected
    const dup = await reqJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { username: 'pilot1', password: 'password123' }
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.data.error, '用户名已被使用，请更换');

    // Bad login rejected
    const badLogin = await reqJson(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'pilot1', password: 'wrong' }
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.data.error, '用户名或密码错误');

    // Save record
    const saveRes = await reqJson(srv.baseUrl, '/api/test/records', {
      method: 'POST',
      cookie: reg.cookie,
      body: { gender: 'male', answers: sampleAnswers }
    });
    assert.equal(saveRes.status, 201);
    const recId = saveRes.data.data.record.id;
    assert.equal(saveRes.data.data.record.type_code, 'male_male_alpha');

    // List & view record
    const listRes = await reqJson(srv.baseUrl, '/api/test/records', { cookie: reg.cookie });
    assert.equal(listRes.data.data.length, 1);

    const viewRes = await reqJson(srv.baseUrl, `/api/test/records/${recId}`, { cookie: reg.cookie });
    assert.equal(viewRes.status, 200);
    assert.equal(viewRes.data.data.type.name, '男·男Alpha');

    // Update profile
    const profRes = await reqJson(srv.baseUrl, '/api/user/profile', {
      method: 'PUT',
      cookie: reg.cookie,
      body: { nickname: '星际领航员', gender: 'male', bio: '探索边境星域' }
    });
    assert.equal(profRes.data.data.user.nickname, '星际领航员');

    // Change password
    const pwRes = await reqJson(srv.baseUrl, '/api/user/password', {
      method: 'PUT',
      cookie: reg.cookie,
      body: { currentPassword: 'password123', newPassword: 'newpassword456' }
    });
    assert.equal(pwRes.status, 200);

    // Delete record
    const delRec = await reqJson(srv.baseUrl, `/api/test/records/${recId}`, {
      method: 'DELETE',
      cookie: reg.cookie
    });
    assert.equal(delRec.status, 200);
    const emptyList = await reqJson(srv.baseUrl, '/api/test/records', { cookie: reg.cookie });
    assert.equal(emptyList.data.data.length, 0);

    // Delete account
    const delAcc = await reqJson(srv.baseUrl, '/api/user/account', {
      method: 'DELETE',
      cookie: reg.cookie,
      body: { password: 'newpassword456' }
    });
    assert.equal(delAcc.status, 200);
    const meAfter = await reqJson(srv.baseUrl, '/api/auth/me', { cookie: reg.cookie });
    assert.equal(meAfter.data.data.user, null);
  } finally {
    await srv.close();
  }
});

test('admin CMS: live updates, validation, min-20 question guard, reorder, articles, pairings, users', async () => {
  const srv = await createTestServer();
  try {
    // Non-admin rejected
    const userReg = await reqJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { username: 'normalu', password: 'password123' }
    });
    const forbidden = await reqJson(srv.baseUrl, '/api/admin/users', { cookie: userReg.cookie });
    assert.equal(forbidden.status, 403);

    // Admin login
    const adminLogin = await reqJson(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'admin123' }
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.cookie;

    // Empty required fields rejected
    const types = (await reqJson(srv.baseUrl, '/api/types')).data.data;
    const targetType = types[0];
    const emptyType = await reqJson(srv.baseUrl, `/api/admin/types/${targetType.id}`, {
      method: 'PUT',
      cookie: adminCookie,
      body: { name: '', pheromone: 'test', traits: 't', description: 'd', life_lesson: 'l' }
    });
    assert.equal(emptyType.status, 400);
    assert.equal(emptyType.data.error, '必填字段不能为空');

    // Valid edit reflects immediately on public endpoint
    const updType = await reqJson(srv.baseUrl, `/api/admin/types/${targetType.id}`, {
      method: 'PUT',
      cookie: adminCookie,
      body: {
        name: targetType.name,
        pheromone: '恒星核心等离子体（修订）',
        traits: targetType.traits,
        description: targetType.description,
        life_lesson: targetType.life_lesson
      }
    });
    assert.equal(updType.status, 200);
    const publicTypesAfter = (await reqJson(srv.baseUrl, '/api/types')).data.data;
    assert.equal(
      publicTypesAfter.find((t) => t.id === targetType.id).pheromone,
      '恒星核心等离子体（修订）'
    );

    // Cannot delete when only 20 questions remain
    const questions = (await reqJson(srv.baseUrl, '/api/questions')).data.data;
    const delBlocked = await reqJson(srv.baseUrl, `/api/admin/questions/${questions[0].id}`, {
      method: 'DELETE',
      cookie: adminCookie
    });
    assert.equal(delBlocked.status, 400);
    assert.equal(delBlocked.data.error, '至少保留20道题目');

    // Add 21st question, reorder, then delete
    const addQ = await reqJson(srv.baseUrl, '/api/admin/questions', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        prompt: '测试新增题干',
        option_a: 'A项',
        option_b: 'B项',
        option_c: 'C项',
        option_d: 'D项'
      }
    });
    assert.equal(addQ.status, 201);
    const newQId = addQ.data.data.id;

    const reorderedIds = [newQId, ...questions.map((q) => q.id)];
    const reorderRes = await reqJson(srv.baseUrl, '/api/admin/questions/reorder', {
      method: 'PUT',
      cookie: adminCookie,
      body: { orderedIds: reorderedIds }
    });
    assert.equal(reorderRes.status, 200);
    assert.equal(reorderRes.data.data[0].id, newQId);

    const delOk = await reqJson(srv.baseUrl, `/api/admin/questions/${newQId}`, {
      method: 'DELETE',
      cookie: adminCookie
    });
    assert.equal(delOk.status, 200);
    assert.equal((await reqJson(srv.baseUrl, '/api/questions')).data.data.length, 20);

    // Article CRUD
    const addArt = await reqJson(srv.baseUrl, '/api/admin/articles', {
      method: 'POST',
      cookie: adminCookie,
      body: { category: 'worldview', title: '测试补充档案', summary: '摘要', content: '正文内容' }
    });
    assert.equal(addArt.status, 201);
    const artId = addArt.data.data.id;
    const updArt = await reqJson(srv.baseUrl, `/api/admin/articles/${artId}`, {
      method: 'PUT',
      cookie: adminCookie,
      body: { category: 'worldview', title: '测试补充档案（更新）', summary: '摘要', content: '正文内容更新' }
    });
    assert.equal(updArt.status, 200);
    const delArt = await reqJson(srv.baseUrl, `/api/admin/articles/${artId}`, {
      method: 'DELETE',
      cookie: adminCookie
    });
    assert.equal(delArt.status, 200);

    // Pairing CRUD
    const addPair = await reqJson(srv.baseUrl, '/api/admin/pairings', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        title: '临时配对',
        combination: 'A × B',
        type_a_code: 'male_male_alpha',
        type_b_code: 'female_female_omega',
        logic: '测试逻辑',
        stability_points: '稳定点',
        risks: '风险',
        suitable_for: '长期'
      }
    });
    assert.equal(addPair.status, 201);
    const delPair = await reqJson(srv.baseUrl, `/api/admin/pairings/${addPair.data.data.id}`, {
      method: 'DELETE',
      cookie: adminCookie
    });
    assert.equal(delPair.status, 200);

    // Users list & records inspection
    const usersRes = await reqJson(srv.baseUrl, '/api/admin/users', { cookie: adminCookie });
    assert.equal(usersRes.status, 200);
    assert.ok(usersRes.data.data.length >= 2);
    const targetUser = usersRes.data.data.find((u) => u.username === 'normalu');
    const userRecs = await reqJson(srv.baseUrl, `/api/admin/users/${targetUser.id}/records`, {
      cookie: adminCookie
    });
    assert.equal(userRecs.status, 200);
    assert.equal(userRecs.data.data.user.username, 'normalu');
  } finally {
    await srv.close();
  }
});
