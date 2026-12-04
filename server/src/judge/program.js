import { readdirSync, readFileSync } from 'node:fs';

// Drivers are plain programs read as text: they run inside Judge0, never inside this server.
const DRIVER_DIR = new URL('./drivers/', import.meta.url);
const PRELUDE = readFileSync(new URL('_prelude.js', DRIVER_DIR), 'utf8');
const DRIVERS = new Map(
  readdirSync(DRIVER_DIR)
    .filter((f) => f.endsWith('.js') && !f.startsWith('_'))
    .map((f) => [f.slice(0, -3), readFileSync(new URL(f, DRIVER_DIR), 'utf8')]),
);

export function hasDriver(slug) {
  return DRIVERS.has(slug);
}

/** One self-contained program for Judge0: the student's code as a string, the shared prelude, then the question's driver. */
export function buildProgram(slug, code) {
  const driver = DRIVERS.get(slug);
  if (driver === undefined) throw new Error(`no_driver:${slug}`);
  return `const __SOLUTION__ = ${JSON.stringify(String(code ?? ''))};\n${PRELUDE}\n${driver}`;
}
