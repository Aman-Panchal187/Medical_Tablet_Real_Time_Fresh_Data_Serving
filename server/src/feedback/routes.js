import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db.js';
import { requireAuth } from '../auth/middleware.js';

const router = Router();
router.use(requireAuth);

// Stops one account from flooding the feedback board.
const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
  message: { error: 'You have sent a lot of feedback. Please try again later.' },
});

const createSchema = z.object({
  rating: z
    .number({ error: 'Please choose a star rating before submitting' })
    .int('Please choose a star rating before submitting')
    .min(1, 'Please choose a star rating before submitting')
    .max(5, 'The rating must be between 1 and 5 stars'),
  // The comment is optional; an empty one is stored as null.
  comment: z
    .string()
    .trim()
    .max(500, 'Comment must be 500 characters or fewer')
    .nullish()
    .transform((v) => v || null),
});

const listSchema = z.object({
  mine: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});

const firstError = (error) => error.issues[0]?.message || 'Invalid input';

router.post('/', createLimiter, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed.error) });

  const { rating, comment } = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO feedback (user_id, rating, comment)
     VALUES ($1, $2, $3)
     RETURNING id, rating, comment, created_at`,
    [req.user.id, rating, comment],
  );
  res.status(201).json({ feedback: rows[0] });
});

router.get('/', async (req, res) => {
  const parsed = listSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed.error) });

  const { mine, limit, offset } = parsed.data;
  const filter = 'WHERE ($2::boolean = false OR f.user_id = $1)';
  const filterArgs = [req.user.id, mine];

  const [list, stats] = await Promise.all([
    pool.query(
      `SELECT f.id, f.rating, f.comment, f.created_at, u.name AS user_name,
              (f.user_id = $1) AS is_mine
       FROM feedback f JOIN users u ON u.id = f.user_id
       ${filter}
       ORDER BY f.created_at DESC, f.id DESC
       LIMIT $3 OFFSET $4`,
      [...filterArgs, limit, offset],
    ),
    pool.query(
      `SELECT count(*)::int AS total, round(avg(f.rating), 1) AS average
       FROM feedback f ${filter}`,
      filterArgs,
    ),
  ]);

  const total = stats.rows[0].total;
  res.json({
    items: list.rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
      userName: r.user_name,
      isMine: r.is_mine,
    })),
    total,
    average: total ? Number(stats.rows[0].average) : null,
    hasMore: offset + list.rows.length < total,
  });
});

export default router;
