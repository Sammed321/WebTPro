import express from 'express';
import { db } from '../db/sqlite.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, (req, res) => {
  const { category, difficulty, roleId, q } = req.query;
  const rows = db.prepare('SELECT * FROM resources').all();

  const bookmarkedIds = new Set();
  if (req.user) {
    const bRows = db
      .prepare('SELECT resource_id FROM user_resource_bookmarks WHERE user_id = ?')
      .all(req.user.id);
    for (const b of bRows) bookmarkedIds.add(b.resource_id);
  }

  let items = rows.map((r) => ({
    id: r.id,
    skillId: r.skill_id,
    skillTag: r.skill_tag,
    roleId: r.role_id,
    title: r.title,
    description: r.description,
    url: r.url,
    platform: r.platform,
    category: r.category,
    difficulty: r.difficulty,
    pricing: r.pricing,
    bookmarked: bookmarkedIds.has(r.id),
  }));

  if (category && category !== 'All') {
    items = items.filter((r) => r.category === String(category));
  }
  if (difficulty && difficulty !== 'All') {
    items = items.filter((r) => r.difficulty === String(difficulty));
  }
  if (roleId && roleId !== 'All') {
    items = items.filter((r) => r.roleId === String(roleId));
  }
  if (q && String(q).trim()) {
    const query = String(q).trim().toLowerCase();
    items = items.filter(
      (r) =>
        r.title.toLowerCase().includes(query) ||
        r.description.toLowerCase().includes(query) ||
        r.skillTag.toLowerCase().includes(query) ||
        r.platform.toLowerCase().includes(query)
    );
  }

  res.json({ resources: items });
});

router.post('/:resourceId/bookmark', requireAuth, (req, res) => {
  const { resourceId } = req.params;
  const resource = db.prepare('SELECT id FROM resources WHERE id = ?').get(resourceId);
  if (!resource) {
    return res.status(404).json({ error: 'Resource not found.' });
  }

  const existing = db
    .prepare('SELECT 1 FROM user_resource_bookmarks WHERE user_id = ? AND resource_id = ?')
    .get(req.user.id, resourceId);

  if (existing) {
    db.prepare('DELETE FROM user_resource_bookmarks WHERE user_id = ? AND resource_id = ?').run(
      req.user.id,
      resourceId
    );
    return res.json({ resourceId, bookmarked: false });
  }

  db.prepare('INSERT INTO user_resource_bookmarks (user_id, resource_id) VALUES (?, ?)').run(
    req.user.id,
    resourceId
  );
  return res.json({ resourceId, bookmarked: true });
});

export default router;
