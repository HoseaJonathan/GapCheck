import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The Judge0 image exposes Express 4 through NODE_PATH. Locally the same version is
// installed as the devDependency "express4"; a junction named "express" points at it.
let libsDir;
function sharedLibs() {
  if (!libsDir) {
    libsDir = mkdtempSync(join(tmpdir(), 'gapcheck-judge-libs-'));
    const express4 = fileURLToPath(new URL('../../node_modules/express4', import.meta.url));
    symlinkSync(express4, join(libsDir, 'express'), 'junction');
    process.once('exit', () => rmSync(libsDir, { recursive: true, force: true }));
  }
  return libsDir;
}

/** Runs a buildProgram() result like Judge0 would: script.js in an empty folder, stdin piped in. */
export function runLocal(program, stdin, { timeoutMs = 10000 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'gapcheck-judge-'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'script.js'), program);
  const env = { ...process.env, NODE_PATH: sharedLibs(), NODE_OPTIONS: '' };
  // `node --test` sets this when run in a terminal. Judge0 has no terminal, and colour
  // codes in stack traces would hide the paths the error message has to strip.
  delete env.FORCE_COLOR;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['script.js'], { cwd: dir, env });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (d) => { stdout += d; });
    child.stderr.setEncoding('utf8').on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.on('error', reject);
    child.on('close', (exitCode) => {
      clearTimeout(timer);
      rmSync(dir, { recursive: true, force: true });
      resolve({ stdout, stderr, exitCode });
    });
    child.stdin.end(stdin);
  });
}
