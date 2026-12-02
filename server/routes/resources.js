import express from 'express';
import { db } from '../db/adapter.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { category, difficulty, roleId, q } = req.query;
    const rows = await db.all('SELECT * FROM resources');

    const bookmarkedIds = new Set();
    if (req.user) {
      const bRows = await db.all(
        'SELECT resource_id FROM user_resource_bookmarks WHERE user_id = ?',
        req.user.id
      );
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
  })
);

router.post(
  '/:resourceId/bookmark',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { resourceId } = req.params;
    const resource = await db.get('SELECT id FROM resources WHERE id = ?', resourceId);
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    const existing = await db.get(
      'SELECT 1 FROM user_resource_bookmarks WHERE user_id = ? AND resource_id = ?',
      req.user.id,
      resourceId
    );

    if (existing) {
      await db.run(
        'DELETE FROM user_resource_bookmarks WHERE user_id = ? AND resource_id = ?',
        req.user.id,
        resourceId
      );
      return res.json({ resourceId, bookmarked: false });
    }

    await db.run(
      'INSERT INTO user_resource_bookmarks (user_id, resource_id) VALUES (?, ?)',
      req.user.id,
      resourceId
    );
    return res.json({ resourceId, bookmarked: true });
  })
);

export default router;
