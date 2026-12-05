// src/config/env.js
// Validates required environment variables at startup so a misconfigured
// deployment fails fast with a clear message instead of throwing opaque
// errors on the first request.

const isProd = process.env.NODE_ENV === 'production';

const required = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
if (isProd) required.push('CLIENT_URL');

const missing = required.filter((key) => !String(process.env[key] || '').trim());

if (missing.length) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  console.error(
    '   Set them in your Render service Environment page (or server/.env for local dev).'
  );
  process.exit(1);
}

const parseClientUrls = (value) =>
  String(value || '')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientUrls: parseClientUrls(process.env.CLIENT_URL),
};
