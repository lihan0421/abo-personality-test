'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('../services/auth');
const {
  PERSONALITY_TYPES,
  QUESTIONS,
  PAIRINGS,
  KNOWLEDGE_ARTICLES
} = require('./seedData');

function initDb(dbPath) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      nickname TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS personality_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      main_type TEXT NOT NULL,
      pheromone TEXT NOT NULL,
      traits TEXT NOT NULL,
      description TEXT NOT NULL,
      life_lesson TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sort_order INTEGER NOT NULL,
      prompt TEXT NOT NULL,
      option_a TEXT NOT NULL,
      option_b TEXT NOT NULL,
      option_c TEXT NOT NULL,
      option_d TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS pairings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      combination TEXT NOT NULL,
      type_a_code TEXT NOT NULL,
      type_b_code TEXT NOT NULL,
      logic TEXT NOT NULL,
      stability_points TEXT NOT NULL,
      risks TEXT NOT NULL,
      suitable_for TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS knowledge_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS test_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      gender TEXT NOT NULL,
      answers_json TEXT NOT NULL,
      counts_json TEXT NOT NULL,
      dominant_option TEXT NOT NULL,
      main_type TEXT NOT NULL,
      type_code TEXT NOT NULL,
      type_name TEXT NOT NULL,
      pheromone TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedIfEmpty(db);
  return db;
}

function seedIfEmpty(db) {
  // 1. Personality Types
  const typeCount = db.prepare('SELECT COUNT(*) AS cnt FROM personality_types').get().cnt;
  if (typeCount === 0) {
    const insertType = db.prepare(`
      INSERT INTO personality_types (code, name, main_type, pheromone, traits, description, life_lesson, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const t of PERSONALITY_TYPES) {
        insertType.run(t.code, t.name, t.main_type, t.pheromone, t.traits, t.description, t.life_lesson, t.sort_order);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // 2. Test Questions
  const questionCount = db.prepare('SELECT COUNT(*) AS cnt FROM questions').get().cnt;
  if (questionCount === 0) {
    const insertQuestion = db.prepare(`
      INSERT INTO questions (sort_order, prompt, option_a, option_b, option_c, option_d)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const q of QUESTIONS) {
        insertQuestion.run(q.sort_order, q.prompt, q.option_a, q.option_b, q.option_c, q.option_d);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // 3. Pairings
  const pairingCount = db.prepare('SELECT COUNT(*) AS cnt FROM pairings').get().cnt;
  if (pairingCount === 0) {
    const insertPairing = db.prepare(`
      INSERT INTO pairings (code, title, combination, type_a_code, type_b_code, logic, stability_points, risks, suitable_for, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const p of PAIRINGS) {
        insertPairing.run(
          p.code,
          p.title,
          p.combination,
          p.type_a_code,
          p.type_b_code,
          p.logic,
          p.stability_points,
          p.risks,
          p.suitable_for,
          p.sort_order
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // 4. Knowledge Articles
  const articleCount = db.prepare('SELECT COUNT(*) AS cnt FROM knowledge_articles').get().cnt;
  if (articleCount === 0) {
    const insertArticle = db.prepare(`
      INSERT INTO knowledge_articles (slug, category, title, summary, content, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const a of KNOWLEDGE_ARTICLES) {
        insertArticle.run(a.slug, a.category, a.title, a.summary, a.content, a.sort_order);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // 5. Default Admin Account (only if no admin exists)
  const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'").get().cnt;
  if (adminCount === 0) {
    const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
    if (!existingAdmin) {
      db.prepare(`
        INSERT INTO users (username, password_hash, nickname, gender, bio, role)
        VALUES (?, ?, ?, ?, ?, 'admin')
      `).run('admin', hashPassword('admin123'), '星际档案管理员', '', 'ABO宇宙人格测试平台系统管理员');
    }
  }
}

module.exports = {
  initDb
};
