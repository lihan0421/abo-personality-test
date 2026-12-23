'use strict';

const express = require('express');
const {
  hashPassword,
  verifyPassword,
  createSession,
  deleteSession,
  setSessionCookie,
  clearSessionCookie
} = require('../services/auth');

function createAuthRouter(db, { requireAuth }) {
  const router = express.Router();

  router.post('/auth/register', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const nickname = String(req.body?.nickname || '').trim() || username;
    const gender = ['male', 'female', ''].includes(String(req.body?.gender || ''))
      ? String(req.body?.gender || '')
      : '';

    if (!username || !password) {
      return res.status(400).json({ ok: false, error: '用户名和密码不能为空' });
    }
    if (username.length < 2 || username.length > 32) {
      return res.status(400).json({ ok: false, error: '用户名长度需在2至32个字符之间' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: '密码长度至少为6位' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      return res.status(409).json({ ok: false, error: '用户名已被使用，请更换' });
    }

    const info = db
      .prepare(`
        INSERT INTO users (username, password_hash, nickname, gender, bio, role)
        VALUES (?, ?, ?, ?, '', 'user')
      `)
      .run(username, hashPassword(password), nickname, gender);

    const user = db
      .prepare('SELECT id, username, nickname, gender, bio, role, created_at FROM users WHERE id = ?')
      .get(info.lastInsertRowid);

    const token = createSession(db, user.id);
    setSessionCookie(res, token);
    res.status(201).json({ ok: true, data: { user } });
  });

  router.post('/auth/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ ok: false, error: '用户名或密码错误' });
    }

    const row = db
      .prepare('SELECT * FROM users WHERE username = ?')
      .get(username);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ ok: false, error: '用户名或密码错误' });
    }

    const token = createSession(db, row.id);
    setSessionCookie(res, token);

    res.json({
      ok: true,
      data: {
        user: {
          id: row.id,
          username: row.username,
          nickname: row.nickname,
          gender: row.gender,
          bio: row.bio,
          role: row.role,
          created_at: row.created_at
        }
      }
    });
  });

  router.post('/auth/logout', (req, res) => {
    if (req.sessionToken) {
      deleteSession(db, req.sessionToken);
    }
    clearSessionCookie(res);
    res.json({ ok: true, data: null });
  });

  router.get('/auth/me', (req, res) => {
    res.json({ ok: true, data: { user: req.user || null } });
  });

  router.put('/user/profile', requireAuth, (req, res) => {
    const nickname = String(req.body?.nickname || '').trim();
    const genderRaw = String(req.body?.gender || '').trim();
    const bio = String(req.body?.bio || '').trim();

    if (!['male', 'female', ''].includes(genderRaw)) {
      return res.status(400).json({ ok: false, error: '性别参数无效' });
    }

    db.prepare(`
      UPDATE users
      SET nickname = ?, gender = ?, bio = ?
      WHERE id = ?
    `).run(nickname || req.user.username, genderRaw, bio.slice(0, 300), req.user.id);

    const user = db
      .prepare('SELECT id, username, nickname, gender, bio, role, created_at FROM users WHERE id = ?')
      .get(req.user.id);

    res.json({ ok: true, data: { user } });
  });

  router.put('/user/password', requireAuth, (req, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ ok: false, error: '当前密码和新密码不能为空' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ ok: false, error: '新密码长度至少为6位' });
    }

    const row = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      return res.status(400).json({ ok: false, error: '当前密码不正确' });
    }

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      hashPassword(newPassword),
      req.user.id
    );

    res.json({ ok: true, data: { updated: true } });
  });

  router.delete('/user/account', requireAuth, (req, res) => {
    const password = String(req.body?.password || '');
    const row = db.prepare('SELECT id, role, password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(400).json({ ok: false, error: '密码验证失败，无法注销账户' });
    }

    if (row.role === 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'").get().cnt;
      if (adminCount <= 1) {
        return res.status(400).json({ ok: false, error: '无法注销最后一个管理员账户' });
      }
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
    clearSessionCookie(res);
    res.json({ ok: true, data: { deleted: true } });
  });

  return router;
}

module.exports = { createAuthRouter };
