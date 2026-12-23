'use strict';

const express = require('express');
const { formatType } = require('../services/scoring');

function createPublicRouter(db) {
  const router = express.Router();

  router.get('/overview', (_req, res) => {
    const typeCount = db.prepare('SELECT COUNT(*) AS cnt FROM personality_types').get().cnt;
    const questionCount = db.prepare('SELECT COUNT(*) AS cnt FROM questions').get().cnt;
    const pairingCount = db.prepare('SELECT COUNT(*) AS cnt FROM pairings').get().cnt;
    const articleCount = db.prepare('SELECT COUNT(*) AS cnt FROM knowledge_articles').get().cnt;

    const featured = db
      .prepare(`
        SELECT id, code, name, main_type, pheromone, traits, life_lesson
        FROM personality_types
        WHERE code IN ('male_male_alpha', 'female_female_beta', 'female_female_omega')
        ORDER BY sort_order ASC
      `)
      .all()
      .map(formatType);

    res.json({
      ok: true,
      data: {
        stats: {
          types: typeCount,
          questions: questionCount,
          pairings: pairingCount,
          articles: articleCount
        },
        featuredTypes: featured
      }
    });
  });

  router.get('/types', (req, res) => {
    const { main_type: mainType } = req.query;
    let rows;
    if (mainType && ['Alpha', 'Beta', 'Omega'].includes(String(mainType))) {
      rows = db
        .prepare('SELECT * FROM personality_types WHERE main_type = ? ORDER BY sort_order ASC, id ASC')
        .all(String(mainType));
    } else {
      rows = db
        .prepare('SELECT * FROM personality_types ORDER BY sort_order ASC, id ASC')
        .all();
    }
    res.json({ ok: true, data: rows.map(formatType) });
  });

  router.get('/pairings', (_req, res) => {
    const principles = db
      .prepare("SELECT * FROM knowledge_articles WHERE category = 'pairing_principles' ORDER BY sort_order ASC, id ASC")
      .all();
    const pairings = db
      .prepare('SELECT * FROM pairings ORDER BY sort_order ASC, id ASC')
      .all();
    res.json({
      ok: true,
      data: {
        principles,
        pairings
      }
    });
  });

  router.get('/articles', (req, res) => {
    const { category } = req.query;
    let rows;
    if (category && ['worldview', 'pairing_principles'].includes(String(category))) {
      rows = db
        .prepare('SELECT * FROM knowledge_articles WHERE category = ? ORDER BY sort_order ASC, id ASC')
        .all(String(category));
    } else {
      rows = db
        .prepare('SELECT * FROM knowledge_articles ORDER BY category ASC, sort_order ASC, id ASC')
        .all();
    }
    res.json({ ok: true, data: rows });
  });

  router.get('/questions', (_req, res) => {
    const rows = db
      .prepare('SELECT id, sort_order, prompt, option_a, option_b, option_c, option_d FROM questions ORDER BY sort_order ASC, id ASC')
      .all();
    res.json({ ok: true, data: rows });
  });

  return router;
}

module.exports = { createPublicRouter };
