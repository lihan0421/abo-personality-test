'use strict';

const crypto = require('node:crypto');
const express = require('express');
const { formatType } = require('../services/scoring');

function isBlank(val) {
  return val === undefined || val === null || String(val).trim() === '';
}

function createAdminRouter(db, { requireAuth, requireAdmin }) {
  const router = express.Router();
  router.use(requireAuth, requireAdmin);

  // ---- Personality Types ----
  router.put('/types/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM personality_types WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该人格类型' });
    }

    const { name, pheromone, traits, description, life_lesson: lifeLesson } = req.body || {};
    if (isBlank(name) || isBlank(pheromone) || isBlank(traits) || isBlank(description) || isBlank(lifeLesson)) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }

    db.prepare(`
      UPDATE personality_types
      SET name = ?, pheromone = ?, traits = ?, description = ?, life_lesson = ?,
          updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      String(name).trim(),
      String(pheromone).trim(),
      String(traits).trim(),
      String(description).trim(),
      String(lifeLesson).trim(),
      id
    );

    const updated = db.prepare('SELECT * FROM personality_types WHERE id = ?').get(id);
    res.json({ ok: true, data: formatType(updated) });
  });

  // ---- Questions ----
  router.post('/questions', (req, res) => {
    const { prompt, option_a: optA, option_b: optB, option_c: optC, option_d: optD } = req.body || {};
    if (isBlank(prompt) || isBlank(optA) || isBlank(optB) || isBlank(optC) || isBlank(optD)) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM questions').get().m;
    const info = db
      .prepare(`
        INSERT INTO questions (sort_order, prompt, option_a, option_b, option_c, option_d)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        maxOrder + 1,
        String(prompt).trim(),
        String(optA).trim(),
        String(optB).trim(),
        String(optC).trim(),
        String(optD).trim()
      );

    const created = db.prepare('SELECT * FROM questions WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ ok: true, data: created });
  });

  router.put('/questions/reorder', (req, res) => {
    const orderedIds = req.body?.orderedIds;
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ ok: false, error: '题目顺序数据无效' });
    }

    const updateStmt = db.prepare(
      "UPDATE questions SET sort_order = ?, updated_at = datetime('now', 'localtime') WHERE id = ?"
    );
    db.exec('BEGIN');
    try {
      orderedIds.forEach((rawId, idx) => {
        updateStmt.run(idx + 1, Number(rawId));
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      return res.status(500).json({ ok: false, error: '调整题目顺序失败' });
    }

    const rows = db.prepare('SELECT * FROM questions ORDER BY sort_order ASC, id ASC').all();
    res.json({ ok: true, data: rows });
  });

  router.put('/questions/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM questions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该测试题目' });
    }

    const { prompt, option_a: optA, option_b: optB, option_c: optC, option_d: optD } = req.body || {};
    if (isBlank(prompt) || isBlank(optA) || isBlank(optB) || isBlank(optC) || isBlank(optD)) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }

    db.prepare(`
      UPDATE questions
      SET prompt = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?,
          updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      String(prompt).trim(),
      String(optA).trim(),
      String(optB).trim(),
      String(optC).trim(),
      String(optD).trim(),
      id
    );

    const updated = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
    res.json({ ok: true, data: updated });
  });

  router.delete('/questions/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM questions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该测试题目' });
    }

    const total = db.prepare('SELECT COUNT(*) AS cnt FROM questions').get().cnt;
    if (total <= 20) {
      return res.status(400).json({ ok: false, error: '至少保留20道题目' });
    }

    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM questions WHERE id = ?').run(id);
      const remaining = db.prepare('SELECT id FROM questions ORDER BY sort_order ASC, id ASC').all();
      const updateOrder = db.prepare('UPDATE questions SET sort_order = ? WHERE id = ?');
      remaining.forEach((row, idx) => updateOrder.run(idx + 1, row.id));
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      return res.status(500).json({ ok: false, error: '删除题目失败' });
    }

    res.json({ ok: true, data: { deletedId: id } });
  });

  // ---- Knowledge Articles ----
  router.post('/articles', (req, res) => {
    const { title, category, summary, content } = req.body || {};
    if (isBlank(title) || isBlank(category) || isBlank(content)) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }
    const cat = String(category).trim();
    if (!['worldview', 'pairing_principles'].includes(cat)) {
      return res.status(400).json({ ok: false, error: '文章分类无效' });
    }

    const slug = `${cat}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM knowledge_articles WHERE category = ?')
      .get(cat).m;

    const info = db
      .prepare(`
        INSERT INTO knowledge_articles (slug, category, title, summary, content, sort_order)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        slug,
        cat,
        String(title).trim(),
        String(summary || '').trim(),
        String(content).trim(),
        maxOrder + 1
      );

    const created = db.prepare('SELECT * FROM knowledge_articles WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ ok: true, data: created });
  });

  router.put('/articles/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM knowledge_articles WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该文章' });
    }

    const { title, category, summary, content, sort_order: sortOrder } = req.body || {};
    if (isBlank(title) || isBlank(category) || isBlank(content)) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }
    const cat = String(category).trim();
    if (!['worldview', 'pairing_principles'].includes(cat)) {
      return res.status(400).json({ ok: false, error: '文章分类无效' });
    }

    db.prepare(`
      UPDATE knowledge_articles
      SET category = ?, title = ?, summary = ?, content = ?, sort_order = ?,
          updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      cat,
      String(title).trim(),
      String(summary || '').trim(),
      String(content).trim(),
      Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : existing.sort_order,
      id
    );

    const updated = db.prepare('SELECT * FROM knowledge_articles WHERE id = ?').get(id);
    res.json({ ok: true, data: updated });
  });

  router.delete('/articles/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM knowledge_articles WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该文章' });
    }
    db.prepare('DELETE FROM knowledge_articles WHERE id = ?').run(id);
    res.json({ ok: true, data: { deletedId: id } });
  });

  // ---- Pairings ----
  router.post('/pairings', (req, res) => {
    const {
      title,
      combination,
      type_a_code: typeACode,
      type_b_code: typeBCode,
      logic,
      stability_points: stabilityPoints,
      risks,
      suitable_for: suitableFor
    } = req.body || {};

    if (
      isBlank(title) ||
      isBlank(combination) ||
      isBlank(typeACode) ||
      isBlank(typeBCode) ||
      isBlank(logic) ||
      isBlank(stabilityPoints) ||
      isBlank(risks) ||
      isBlank(suitableFor)
    ) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }

    const code = `pairing_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM pairings').get().m;

    const info = db
      .prepare(`
        INSERT INTO pairings (
          code, title, combination, type_a_code, type_b_code,
          logic, stability_points, risks, suitable_for, sort_order
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        code,
        String(title).trim(),
        String(combination).trim(),
        String(typeACode).trim(),
        String(typeBCode).trim(),
        String(logic).trim(),
        String(stabilityPoints).trim(),
        String(risks).trim(),
        String(suitableFor).trim(),
        maxOrder + 1
      );

    const created = db.prepare('SELECT * FROM pairings WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ ok: true, data: created });
  });

  router.put('/pairings/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM pairings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该配对公式' });
    }

    const {
      title,
      combination,
      type_a_code: typeACode,
      type_b_code: typeBCode,
      logic,
      stability_points: stabilityPoints,
      risks,
      suitable_for: suitableFor
    } = req.body || {};

    if (
      isBlank(title) ||
      isBlank(combination) ||
      isBlank(typeACode) ||
      isBlank(typeBCode) ||
      isBlank(logic) ||
      isBlank(stabilityPoints) ||
      isBlank(risks) ||
      isBlank(suitableFor)
    ) {
      return res.status(400).json({ ok: false, error: '必填字段不能为空' });
    }

    db.prepare(`
      UPDATE pairings
      SET title = ?, combination = ?, type_a_code = ?, type_b_code = ?,
          logic = ?, stability_points = ?, risks = ?, suitable_for = ?,
          updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      String(title).trim(),
      String(combination).trim(),
      String(typeACode).trim(),
      String(typeBCode).trim(),
      String(logic).trim(),
      String(stabilityPoints).trim(),
      String(risks).trim(),
      String(suitableFor).trim(),
      id
    );

    const updated = db.prepare('SELECT * FROM pairings WHERE id = ?').get(id);
    res.json({ ok: true, data: updated });
  });

  router.delete('/pairings/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM pairings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: '未找到该配对公式' });
    }
    db.prepare('DELETE FROM pairings WHERE id = ?').run(id);
    res.json({ ok: true, data: { deletedId: id } });
  });

  // ---- Users Management ----
  router.get('/users', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT u.id, u.username, u.nickname, u.gender, u.bio, u.role, u.created_at,
               (SELECT COUNT(*) FROM test_records r WHERE r.user_id = u.id) AS test_count
        FROM users u
        ORDER BY u.id DESC
      `)
      .all();
    res.json({ ok: true, data: rows });
  });

  router.get('/users/:id/records', (req, res) => {
    const id = Number(req.params.id);
    const user = db
      .prepare('SELECT id, username, nickname, gender, bio, role, created_at FROM users WHERE id = ?')
      .get(id);
    if (!user) {
      return res.status(404).json({ ok: false, error: '未找到该用户' });
    }
    const records = db
      .prepare(`
        SELECT id, user_id, gender, counts_json, dominant_option, main_type, type_code, type_name, pheromone, created_at
        FROM test_records
        WHERE user_id = ?
        ORDER BY id DESC
      `)
      .all(id)
      .map((r) => ({
        ...r,
        counts: (() => {
          try {
            return JSON.parse(r.counts_json);
          } catch {
            return {};
          }
        })()
      }));

    res.json({ ok: true, data: { user, records } });
  });

  return router;
}

module.exports = { createAdminRouter };
