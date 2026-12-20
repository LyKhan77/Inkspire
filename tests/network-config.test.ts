import { afterEach, expect, test } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { networkInterfaces, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readConfig } from '../server/config';
import { assertLANInterface, caddyEnvironment, prepareLAN, renderCaddyfile } from '../server/lan';

const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))); });
const config = readConfig({ INKSPIRE_PUBLIC_ORIGIN: 'https://192.168.1.20:8443', INKSPIRE_PORT: '4193' });
const hostnameConfig = readConfig({ INKSPIRE_PUBLIC_ORIGIN: 'https://inkspire.local:8443', INKSPIRE_PORT: '4193' });

test('explicit interface and no implicit localhost or wildcard fallback', () => {
  expect(() => assertLANInterface(config, ['192.168.1.20'])).not.toThrow();
  expect(() => assertLANInterface(config, ['192.168.1.21'])).toThrow('IP LAN tidak terpasang pada host.');
  expect(() => renderCaddyfile(readConfig({}), '/tmp/inkspire')).toThrow();
  const text = renderCaddyfile(config, '/tmp/inkspire');
  expect(text).toContain('bind 192.168.1.20');
  expect(text).toContain('reverse_proxy 127.0.0.1:4193');
  for (const line of ['admin off', 'persist_config off', 'skip_install_trust', 'auto_https disable_redirects', 'tls internal', 'protocols h1 h2']) expect(text).toContain(line);
  expect(text).not.toMatch(/0\.0\.0\.0|header_up|IMAGE_GENERATION|file_server/u);
});

test('non-canonical Host is rejected on the same LAN listener', () => {
  const text = renderCaddyfile(config, '/tmp/inkspire');
  expect(text).toContain('https://192.168.1.20:8443 {');
  expect(text).toContain('https://:8443 {');
  // The fallback must share the explicit LAN bind and never open a wildcard or extra port.
  expect(text.match(/bind 192\.168\.1\.20/gu)).toHaveLength(2);
  expect(text).not.toMatch(/https:\/\/\*|0\.0\.0\.0|bind :|:\s*80\b/u);
  const fallback = text.split('https://:8443 {')[1]!;
  expect(fallback).toContain('respond 403');
  expect(fallback).not.toContain('reverse_proxy');
  expect(fallback).not.toMatch(/https?:\/\//u);
});

test('container mode renders hostname virtual host without bind and proxies to app service', () => {
  const text = renderCaddyfile(hostnameConfig, '/app', { container: true });
  expect(text).toContain('https://inkspire.local:8443 {');
  expect(text).toContain('reverse_proxy app:4193');
  expect(text).toContain('https://:8443 {');
  expect(text).not.toMatch(/\bbind\b/u);
  expect(text).not.toContain('127.0.0.1:4193');
  expect(text).toContain('respond 403');
  expect(() => renderCaddyfile(hostnameConfig, '/app')).toThrow('Konfigurasi LAN hostname memerlukan mode container.');
  const ipContainer = renderCaddyfile(config, '/app', { container: true });
  expect(ipContainer).toContain('https://192.168.1.20:8443 {');
  expect(ipContainer).toContain('reverse_proxy app:4193');
  expect(ipContainer).toContain('default_sni 192.168.1.20');
  expect(ipContainer).not.toMatch(/\bbind\b/u);
  expect(text).toContain('default_sni inkspire.local');
});

test('generated storage path stays absolute and outside dist', () => {
  const root = resolve('/tmp/inkspire root');
  const text = renderCaddyfile(config, root);
  expect(text).toContain('"');
  expect(text).toContain('default_sni 192.168.1.20');
  expect(text).toContain(`storage file_system ${JSON.stringify(resolve(root, '.inkspire-lan', 'data'))}`);
  expect(text).not.toMatch(/\bdist\b/u);
});

test('child environment excludes operator credentials', () => {
  const env = caddyEnvironment({ PATH: '/bin', IMAGE_GENERATION_SERVICE_TOKEN: 'SECRET',
    IMAGE_GENERATION_BASE_URL: 'http://private', INKSPIRE_PUBLIC_ORIGIN: config.origin, OTHER_SECRET: 'SECRET' }, '/tmp/inkspire');
  expect(env.PATH).toBe('/bin');
  expect(JSON.stringify(env)).not.toContain('SECRET');
  expect(env.IMAGE_GENERATION_BASE_URL).toBeUndefined();
  expect(env.IMAGE_GENERATION_SERVICE_TOKEN).toBeUndefined();
  expect(env.XDG_DATA_HOME).toContain('.inkspire-lan');
});

test('prepare writes only project-local private files after interface validation', async () => {
  const root = await mkdtemp(join(tmpdir(), 'inkspire-lan-config-')); roots.push(root);
  await expect(prepareLAN(config, root, [])).rejects.toThrow('IP LAN tidak terpasang');
  await expect(prepareLAN(hostnameConfig, root, ['192.168.1.20']))
    .rejects.toThrow('Konfigurasi LAN hostname memerlukan mode container.');
  const path = await prepareLAN(config, root, ['192.168.1.20']);
  expect(await readFile(path, 'utf8')).toContain(config.origin);
  const containerRoot = await mkdtemp(join(tmpdir(), 'inkspire-lan-container-')); roots.push(containerRoot);
  const containerPath = await prepareLAN(hostnameConfig, containerRoot, [], { container: true });
  expect(await readFile(containerPath, 'utf8')).toContain('reverse_proxy app:4193');
  if (process.platform !== 'win32') {
    expect((await stat(join(root, '.inkspire-lan'))).mode & 0o777).toBe(0o700);
    expect((await stat(path)).mode & 0o777).toBe(0o600);
  }
});

function cli(root: string, args: string[], env: NodeJS.ProcessEnv) {
  return spawnSync(process.execPath, [resolve('dist-server/server/lan-cli.js'), ...args], {
    cwd: root, encoding: 'utf8', env,
  });
}

test('CLI invalid interface exits nonzero without exposing credentials or writing config', async () => {
  const root = await mkdtemp(join(tmpdir(), 'inkspire-lan-cli-')); roots.push(root);
  const addresses = Object.values(networkInterfaces()).flatMap(items => items ?? []).map(item => item.address);
  const unusedIP = ['192.168.255.254', '10.255.255.254', '172.31.255.254'].find(ip => !addresses.includes(ip));
  expect(unusedIP).toBeTruthy();
  const child = cli(root, ['--write-only'], { PATH: process.env.PATH,
    INKSPIRE_PUBLIC_ORIGIN: `https://${unusedIP}:8443`, IMAGE_GENERATION_SERVICE_TOKEN: 'SECRET' });
  expect(child.status).toBe(1);
  expect(child.stderr).toContain('IP LAN tidak terpasang pada host.');
  expect(child.stderr).not.toContain('SECRET');
  await expect(stat(join(root, '.inkspire-lan'))).rejects.toMatchObject({ code: 'ENOENT' });
});

test('CLI container mode accepts hostname origin and rejects HTTPS port mismatch', async () => {
  const root = await mkdtemp(join(tmpdir(), 'inkspire-lan-cli-container-')); roots.push(root);
  const ok = cli(root, ['--write-only', '--container'], { PATH: process.env.PATH,
    INKSPIRE_PORT: '4193', INKSPIRE_PUBLIC_ORIGIN: 'https://inkspire.local:8443',
    INKSPIRE_HTTPS_PORT: '8443', IMAGE_GENERATION_SERVICE_TOKEN: 'SECRET' });
  expect(ok.status).toBe(0);
  expect(ok.stdout).toContain('https://inkspire.local:8443');
  expect(ok.stdout).not.toContain('SECRET');
  const text = await readFile(join(root, '.inkspire-lan/Caddyfile'), 'utf8');
  expect(text).toContain('reverse_proxy app:4193');
  expect(text).not.toContain('SECRET');
  expect(text).not.toMatch(/\bbind\b/u);

  const mismatchRoot = await mkdtemp(join(tmpdir(), 'inkspire-lan-cli-port-')); roots.push(mismatchRoot);
  const mismatch = cli(mismatchRoot, ['--write-only', '--container'], { PATH: process.env.PATH,
    INKSPIRE_PORT: '4193', INKSPIRE_PUBLIC_ORIGIN: 'https://inkspire.local:8443',
    INKSPIRE_HTTPS_PORT: '9443', IMAGE_GENERATION_SERVICE_TOKEN: 'SECRET' });
  expect(mismatch.status).toBe(1);
  expect(mismatch.stderr).toContain('Port HTTPS tidak cocok.');
  expect(mismatch.stderr).not.toContain('SECRET');
  await expect(stat(join(mismatchRoot, '.inkspire-lan'))).rejects.toMatchObject({ code: 'ENOENT' });
});

test('CLI rejects invalid arguments and localhost config before spawning Caddy', async () => {
  const root = await mkdtemp(join(tmpdir(), 'inkspire-lan-cli-args-')); roots.push(root);
  const badArg = cli(root, ['--serve-anywhere'], { PATH: process.env.PATH,
    INKSPIRE_PUBLIC_ORIGIN: 'https://192.168.1.20:8443' });
  expect(badArg.status).toBe(1);
  expect(badArg.stderr).toContain('Argumen LAN tidak valid.');
  const noLAN = cli(root, ['--write-only'], { PATH: process.env.PATH });
  expect(noLAN.status).toBe(1);
  expect(noLAN.stderr).toContain('Konfigurasi LAN production diperlukan.');
  expect(noLAN.stderr).not.toContain('undefined');
  await expect(stat(join(root, '.inkspire-lan'))).rejects.toMatchObject({ code: 'ENOENT' });
  const containerNoLAN = cli(root, ['--write-only', '--container'], { PATH: process.env.PATH });
  expect(containerNoLAN.status).toBe(1);
  expect(containerNoLAN.stderr).toContain('Konfigurasi LAN production diperlukan.');
  await expect(stat(join(root, '.inkspire-lan'))).rejects.toMatchObject({ code: 'ENOENT' });
});

/**
 * RFC 1918 only: 10/8, 172.16/12, 192.168/16. A bare `172.` prefix would also match
 * publicly routable space such as 172.1.2.3.
 */
function isPrivateIPv4(address: string): boolean {
  const [first, second] = address.split('.').map(Number);
  if (!Number.isInteger(first) || !Number.isInteger(second)) return false;
  return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
}

const lanIP = Object.values(networkInterfaces()).flatMap(items => items ?? [])
  .filter(item => item.family === 'IPv4' && !item.internal)
  .map(item => item.address)
  .find(isPrivateIPv4);

test.skipIf(!lanIP)('CLI write-only creates config and never starts Caddy', async () => {
  const root = await mkdtemp(join(tmpdir(), 'inkspire-lan-cli-ok-')); roots.push(root);
  const child = cli(root, ['--write-only'], { PATH: process.env.PATH,
    INKSPIRE_PORT: '4193', INKSPIRE_PUBLIC_ORIGIN: `https://${lanIP}:18443`,
    IMAGE_GENERATION_SERVICE_TOKEN: 'SECRET' });
  expect(child.status).toBe(0);
  expect(child.stdout).toContain(`https://${lanIP}:18443`);
  expect(child.stdout).not.toContain('SECRET');
  const text = await readFile(join(root, '.inkspire-lan/Caddyfile'), 'utf8');
  expect(text).toContain(`bind ${lanIP}`);
  expect(text).toContain('reverse_proxy 127.0.0.1:4193');
  expect(text).not.toContain('SECRET');
});