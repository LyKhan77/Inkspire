import { readPublicOrigin } from './origin.js';
export type BindHost = '127.0.0.1' | '0.0.0.0';
export interface AppConfig {
  port: number; origin: string; bindHost: BindHost; mode: 'development' | 'production';
  imageGenerationBaseURL: string | null; imageGenerationServiceToken: string | null; generationTimeoutMs: number;
}
export function readConfig(env: NodeJS.ProcessEnv, development = false): AppConfig {
  const port = Number(env.INKSPIRE_PORT ?? 4173);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('INKSPIRE_PORT tidak valid.');
  const publicOrigin = readPublicOrigin(env.INKSPIRE_PUBLIC_ORIGIN);
  if (publicOrigin && development) throw new Error('Akses LAN membutuhkan mode production.');
  const bindHost = env.INKSPIRE_BIND_HOST ?? '127.0.0.1';
  if (bindHost !== '127.0.0.1' && bindHost !== '0.0.0.0') throw new Error('Konfigurasi bind host tidak valid.');
  if (bindHost === '0.0.0.0' && (development || !publicOrigin)) throw new Error('Konfigurasi bind host tidak valid.');
  let base: string | null = null;
  if (env.IMAGE_GENERATION_BASE_URL) {
    try { const url = new URL(env.IMAGE_GENERATION_BASE_URL); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error(); base = url.href; }
    catch { throw new Error('Konfigurasi URL Image Generation tidak valid.'); }
  }
  const token = env.IMAGE_GENERATION_SERVICE_TOKEN || null;
  if (token && /[\r\n]/.test(token)) throw new Error('Konfigurasi token Image Generation tidak valid.');
  return { port, origin: publicOrigin ?? `http://127.0.0.1:${port}`, bindHost, mode: development ? 'development' : 'production', imageGenerationBaseURL: base, imageGenerationServiceToken: token, generationTimeoutMs: 3_660_000 };
}
