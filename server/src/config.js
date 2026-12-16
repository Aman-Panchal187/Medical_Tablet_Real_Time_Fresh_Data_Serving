import 'dotenv/config';

function required(key) {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

const num = (key, fallback) => {
  const v = Number(process.env[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: num('PORT', 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',

  databaseUrl: required('DATABASE_URL'),

  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET'),
  accessTtlSeconds: num('ACCESS_TOKEN_TTL_SECONDS', 15 * 60), // 15 min
  refreshTtlSeconds: num('REFRESH_TOKEN_TTL_SECONDS', 7 * 24 * 60 * 60), // 7 days

  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  tavilyApiKey: process.env.TAVILY_API_KEY || '',

  // 0 = results never expire; the in-memory cache only clears when the server restarts.
  cacheTtlSeconds: Number.isFinite(Number(process.env.CACHE_TTL_SECONDS)) && process.env.CACHE_TTL_SECONDS !== undefined && process.env.CACHE_TTL_SECONDS !== '' ? Number(process.env.CACHE_TTL_SECONDS) : 0,
  notFoundCacheTtlSeconds: num('NOT_FOUND_CACHE_TTL_SECONDS', 10 * 60),
  searchRateLimitPerMinute: num('SEARCH_RATE_LIMIT_PER_MINUTE', 8),

  // Comma separated list that overrides the built-in trusted domain list.
  trustedDomainsOverride: (process.env.TRUSTED_DOMAINS || '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean),
};

config.isProd = config.env === 'production';
