'use strict';

const express = require('express');
const { evaluateTest, formatType, matchPairingsForType } = require('../services/scoring');

function createTestRouter(db, { requireAuth }) {
  const router = express.Router();

  function loadCatalog() {
    const questions = db
      .prepare('SELECT * FROM questions ORDER BY sort_order ASC, id ASC')
      .all();
    const types = db
      .prepare('SELECT * FROM personality_types ORDER BY sort_order ASC, id ASC')
      .all();
    const pairings = db
      .prepare('SELECT * FROM pairings ORDER BY sort_order ASC, id ASC')
      .all();
    return { questions, types, pairings };
  }

  router.post('/evaluate', (req, res) => {
    try {
      const { gender, answers } = req.body || {};
      const { questions, types, pairings } = loadCatalog();
      const result = evaluateTest({ gender, answers, questions, types, pairings });
      res.json({ ok: true, data: result });
    } catch (err) {
      res.status(err.status || 500).json({ ok: false, error: err.message || '评估失败' });
    }
  });

  router.post('/records', (req, res) => {
    if (!req.user) {
      return res.status(401).json({ ok: false, error: '请先登录后再保存测试结果' });
    }
    try {
      const { gender, answers } = req.body || {};
      const { questions, types, pairings } = loadCatalog();
      const result = evaluateTest({ gender, answers, questions, types, pairings });

      const insert = db
        .prepare(`
          INSERT INTO test_records (
            user_id, gender, answers_json, counts_json,
            dominant_option, main_type, type_code, type_name, pheromone
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          req.user.id,
          result.gender,
          JSON.stringify(result.answers),
          JSON.stringify(result.counts),
          result.dominant_option,
          result.main_type,
          result.type.code,
          result.type.name,
          result.type.pheromone
        );

      const savedRecord = db
        .prepare('SELECT id, user_id, gender, counts_json, dominant_option, main_type, type_code, type_name, pheromone, created_at FROM test_records WHERE id = ?')
        .get(insert.lastInsertRowid);

      res.status(201).json({
        ok: true,
        data: {
          record: {
            ...savedRecord,
            counts: JSON.parse(savedRecord.counts_json)
          },
          report: result
        }
      });
    } catch (err) {
      res.status(err.status || 500).json({ ok: false, error: err.message || '保存测试结果失败' });
    }
  });

  router.get('/records', requireAuth, (req, res) => {
    const rows = db
      .prepare(`
        SELECT id, user_id, gender, counts_json, dominant_option, main_type, type_code, type_name, pheromone, created_at
        FROM test_records
        WHERE user_id = ?
        ORDER BY id DESC
      `)
      .all(req.user.id)
      .map((row) => ({
        ...row,
        counts: safeParseJson(row.counts_json, {})
      }));

    res.json({ ok: true, data: rows });
  });

  router.get('/records/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: '无效的记录编号' });
    }

    const row = db
      .prepare('SELECT * FROM test_records WHERE id = ?')
      .get(id);

    if (!row) {
      return res.status(404).json({ ok: false, error: '测试记录不存在' });
    }

    if (row.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ ok: false, error: '无权查看此测试记录' });
    }

    const { types, pairings } = loadCatalog();
    const currentType = types.find((t) => t.code === row.type_code) || {
      code: row.type_code,
      name: row.type_name,
      main_type: row.main_type,
      pheromone: row.pheromone,
      traits: '',
      description: '该人格类型配置已被管理员更新或移除。',
      life_lesson: ''
    };
    const pairingMatch = matchPairingsForType(currentType, types, pairings);
    const counts = safeParseJson(row.counts_json, { A: 0, B: 0, C: 0, D: 0 });
    const answers = safeParseJson(row.answers_json, []);

    res.json({
      ok: true,
      data: {
        id: row.id,
        user_id: row.user_id,
        gender: row.gender,
        created_at: row.created_at,
        counts,
        answers,
        total_questions: answers.length,
        dominant_option: row.dominant_option,
        tendency_label:
          row.dominant_option === 'B'
            ? 'Exploratory Alpha（归入Alpha大类）'
            : row.dominant_option === 'A'
            ? 'Alpha'
            : row.dominant_option === 'C'
            ? 'Beta'
            : 'Omega',
        main_type: currentType.main_type,
        type: formatType(currentType),
        pairings: pairingMatch
      }
    });
  });

  router.delete('/records/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: '无效的记录编号' });
    }

    const row = db.prepare('SELECT id, user_id FROM test_records WHERE id = ?').get(id);
    if (!row) {
      return res.status(404).json({ ok: false, error: '测试记录不存在' });
    }
    if (row.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ ok: false, error: '无权删除此测试记录' });
    }

    db.prepare('DELETE FROM test_records WHERE id = ?').run(id);
    res.json({ ok: true, data: { deletedId: id } });
  });

  return router;
}

function safeParseJson(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

module.exports = { createTestRouter };
