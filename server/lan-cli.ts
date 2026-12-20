import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { readConfig } from './config.js';
import { caddyEnvironment, prepareLAN } from './lan.js';

const SAFE_MESSAGES = new Set([
  'INKSPIRE_PORT tidak valid.',
  'INKSPIRE_PUBLIC_ORIGIN tidak valid.',
  'Konfigurasi URL Image Generation tidak valid.',
  'Konfigurasi token Image Generation tidak valid.',
  'Konfigurasi bind host tidak valid.',
  'Konfigurasi LAN production diperlukan.',
  'IP LAN tidak terpasang pada host.',
  'Konfigurasi LAN hostname memerlukan mode container.',
  'Port HTTPS tidak cocok.',
  'Argumen LAN tidak valid.',
]);

try {
  const args = process.argv.slice(2);
  for (const arg of args) {
    if (arg !== '--write-only' && arg !== '--container') throw new Error('Argumen LAN tidak valid.');
  }
  const container = args.includes('--container');
  const config = readConfig(process.env);
  if (container) {
    if (!config.origin.startsWith('https://')) throw new Error('Konfigurasi LAN production diperlukan.');
    const httpsPort = process.env.INKSPIRE_HTTPS_PORT ?? '8445';
    if (!/^[1-9]\d{3,4}$/.test(httpsPort) || Number(httpsPort) !== Number(new URL(config.origin).port)) {
      throw new Error('Port HTTPS tidak cocok.');
    }
  }
  const addresses = Object.values(networkInterfaces()).flatMap(items => items ?? [])
    .filter(item => item.family === 'IPv4').map(item => item.address);
  const root = process.cwd();
  const file = await prepareLAN(config, root, addresses, { container });
  console.log(`Inkspire LAN: ${config.origin}`);
  console.log(`Caddyfile: ${file}`);
  if (!args.includes('--write-only')) {
    const child = spawn('caddy', ['run', '--config', file, '--adapter', 'caddyfile'], {
      cwd: root, env: caddyEnvironment(process.env, root), stdio: 'inherit', shell: false,
    });
    let stopping = false;
    const stop = () => { stopping = true; child.kill('SIGTERM'); };
    const removeSignals = () => {
      process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop);
    };
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
    child.once('error', () => {
      removeSignals();
      console.error('Caddy tidak dapat dijalankan. Periksa executable pada PATH.');
      process.exitCode = 1;
    });
    child.once('exit', code => {
      removeSignals();
      process.exitCode = stopping ? 0 : (code ?? 1);
    });
  }
} catch (error) {
  const message = error instanceof Error && SAFE_MESSAGES.has(error.message)
    ? error.message : 'Konfigurasi LAN gagal. Periksa environment dan izin folder lokal.';
  console.error(message);
  process.exitCode = 1;
}
