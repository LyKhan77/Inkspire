import { execFile, spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const run = promisify(execFile);
const source = resolve('scripts/docker.ps1');
const templateSource = resolve('deploy/docker.env.example');

function findPowerShell(): string | null {
  if (process.platform !== 'win32') return null;
  for (const name of ['powershell', 'pwsh']) {
    const found = spawnSync(name, ['-NoProfile', '-Command', 'exit 0'], { stdio: 'ignore' });
    if (found.status === 0) return name;
  }
  return null;
}
const powershell = findPowerShell();

interface Result { code: number; stdout: string; stderr: string }

async function fixture(action: (root: string, invoke: (args: string[], extra?: NodeJS.ProcessEnv) => Promise<Result>,
  calls: () => Promise<string[]>) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'inkspire docker ps-'));
  const bin = join(root, 'bin');
  const log = join(root, 'calls.log');
  await mkdir(bin);
  await mkdir(join(root, 'scripts'));
  await mkdir(join(root, 'deploy'));
  try {
    await copyFile(source, join(root, 'scripts/docker.ps1'));
    await copyFile(templateSource, join(root, 'deploy/docker.env.example'));
    await writeFile(join(root, 'compose.yaml'), 'name: inkspire\n');
    await writeFile(join(bin, 'docker.cmd'), [
      '@echo off',
      'echo %*>>"%INKSPIRE_TEST_LOG%"',
      'if "%1"=="info" exit /b 0',
      'if "%1"=="compose" if "%2"=="version" exit /b 0',
      'exit /b 0',
      '',
    ].join('\r\n'));
    const invoke = async (args: string[], extra: NodeJS.ProcessEnv = {}): Promise<Result> => {
      try {
        const result = await run(powershell!, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'scripts/docker.ps1'), ...args], {
          cwd: tmpdir(), timeout: 15000, env: {
            ...process.env, COMPUTERNAME: 'Test-Host', INKSPIRE_TEST_LOG: log,
            PATH: [bin, process.env.PATH ?? ''].join(';'), ...extra,
          },
        });
        return { code: 0, stdout: result.stdout, stderr: result.stderr };
      } catch (error) {
        const failure = error as { code: number; stdout: string; stderr: string };
        return { code: failure.code, stdout: failure.stdout, stderr: failure.stderr };
      }
    };
    const calls = async (): Promise<string[]> => {
      try { return (await readFile(log, 'utf8')).split(/\r?\n/).filter(Boolean); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []; throw error; }
    };
    await action(root, invoke, calls);
  } finally { await rm(root, { recursive: true, force: true }); }
}

describe.skipIf(!powershell)('Docker helper for Windows PowerShell', () => {
  it('shows help without creating configuration', async () => {
    await fixture(async (root, invoke, calls) => {
      const result = await invoke(['help']);
      expect(result.code).toBe(0);
      expect(result.stdout).toContain('init');
      await expect(readFile(join(root, '.env.docker'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' });
      expect(await calls()).toEqual([]);
    });
  });
  it('initializes .env.docker with an automatic .local origin', async () => {
    await fixture(async (root, invoke, calls) => {
      const result = await invoke(['init']);
      expect(result.code, result.stderr).toBe(0);
      const text = await readFile(join(root, '.env.docker'), 'utf8');
      expect(text).toContain('INKSPIRE_PUBLIC_ORIGIN=https://test-host.local:8445\n');
      expect(text).toContain('INKSPIRE_HTTPS_PORT=8445\n');
      expect(await calls()).toEqual([]);
    });
  });
  it('validates arguments before touching Docker', async () => {
    await fixture(async (_root, invoke, calls) => {
      expect((await invoke(['destroy'])).code).toBe(1);
      expect((await invoke(['init', 'unexpected'])).code).toBe(1);
      expect(await calls()).toEqual([]);
    });
  });
  it('builds and recreates this project through Compose', async () => {
    await fixture(async (root, invoke, calls) => {
      expect((await invoke(['init'])).code).toBe(0);
      const result = await invoke(['up']);
      expect(result.code, result.stderr).toBe(0);
      const logged = (await calls()).join('\n');
      expect(logged).toContain('compose --project-directory');
      expect(logged).toContain('--project-name inkspire');
      expect(logged).toContain('config --quiet');
      expect(logged).toContain('build lan-config');
      expect(logged).toContain('up -d --force-recreate');
      expect(logged).toContain('ps --all');
      expect(logged).toContain(`--env-file "${join(root, '.env.docker')}"`);
    });
  });
});
