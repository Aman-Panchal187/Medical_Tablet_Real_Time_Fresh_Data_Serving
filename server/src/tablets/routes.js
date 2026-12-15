import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { requireAuth } from '../auth/middleware.js';
import { cacheStats, getOrFetch, normalizeKey } from './cache.js';
import { LookupError, checkFoodInteraction, checkInteraction, lookupTablet } from './gemini.js';

const router = Router();
router.use(requireAuth);

// Per-user limit protects the free Gemini quota.
const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: config.searchRateLimitPerMinute,
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
  message: { error: 'Too many searches. Please wait a moment.' },
});

const drugName = z
  .string()
  .trim()
  .min(2, 'Enter at least 2 characters')
  .max(80, 'Name is too long')
  .regex(/^[\p{L}\p{N}\s.\-+/()%]+$/u, 'Use only letters, numbers and basic punctuation');

const refreshFlag = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => v === 'true');

const querySchema = z.object({ name: drugName, refresh: refreshFlag });

const interactionSchema = z.object({ drugA: drugName, drugB: drugName, refresh: refreshFlag });

router.get('/search', searchLimiter, async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }

  const { name, refresh } = parsed.data;
  const key = normalizeKey(name);

  try {
    const result = await getOrFetch(key, () => lookupTablet(name), { refresh });
    return res.json({
      query: name,
      ...result.data,
      meta: {
        cached: result.cached,
        fetchedAt: result.fetchedAt,
        expiresAt: result.expiresAt,
      },
    });
  } catch (err) {
    if (err instanceof LookupError) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});

router.get('/interaction', searchLimiter, async (req, res) => {
  const parsed = interactionSchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }

  const { drugA, drugB, refresh } = parsed.data;
  const names = [normalizeKey(drugA), normalizeKey(drugB)];
  if (names[0] === names[1]) {
    return res.status(400).json({ error: 'Enter two different medicines' });
  }
  // Order does not matter: "A + B" and "B + A" share one cache entry.
  const key = `interaction:${[...names].sort().join('|')}`;

  try {
    const result = await getOrFetch(key, () => checkInteraction(drugA, drugB), { refresh });
    return res.json({
      ...result.data,
      meta: {
        cached: result.cached,
        fetchedAt: result.fetchedAt,
        expiresAt: result.expiresAt,
      },
    });
  } catch (err) {
    if (err instanceof LookupError) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});

const foodSchema = z.object({ drug: drugName, food: drugName, refresh: refreshFlag });

router.get('/food-interaction', searchLimiter, async (req, res) => {
  const parsed = foodSchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }

  const { drug, food, refresh } = parsed.data;
  // Here the order matters (medicine first, then food).
  const key = `food:${normalizeKey(drug)}|${normalizeKey(food)}`;

  try {
    const result = await getOrFetch(key, () => checkFoodInteraction(drug, food), { refresh });
    return res.json({
      ...result.data,
      meta: {
        cached: result.cached,
        fetchedAt: result.fetchedAt,
        expiresAt: result.expiresAt,
      },
    });
  } catch (err) {
    if (err instanceof LookupError) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});

router.get('/cache-stats', (_req, res) => {
  res.json(cacheStats());
});

export default router;
