import { JudgeUnavailableError } from './errors.js';

const FIELDS = 'token,status,stdout,stderr,compile_output,message,time,memory';
// One slow request must not eat the whole deadline on its own.
const REQUEST_TIMEOUT_MS = 5000;

const toB64 = (text) => Buffer.from(String(text ?? ''), 'utf8').toString('base64');
const fromB64 = (text) => (text ? Buffer.from(text, 'base64').toString('utf8') : '');
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function call(url, init, deadline) {
  const timeout = Math.max(1, Math.min(REQUEST_TIMEOUT_MS, deadline - Date.now()));
  let res;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
  } catch (err) {
    throw new JudgeUnavailableError(`judge0 unreachable: ${err.message}`, { cause: err });
  }
  if (!res.ok) throw new JudgeUnavailableError(`judge0 answered ${res.status}`);
  try {
    return await res.json();
  } catch (err) {
    throw new JudgeUnavailableError('judge0 answered with invalid JSON', { cause: err });
  }
}

function toRun(submission) {
  const stderr = [fromB64(submission.stderr), fromB64(submission.compile_output)].filter(Boolean).join('\n');
  return {
    statusId: submission.status?.id,
    stdout: fromB64(submission.stdout),
    stderr,
    timeSec: submission.time == null ? null : Number(submission.time),
    memoryKb: submission.memory ?? null,
  };
}

/**
 * Runs every program on Judge0 as one batch and waits for all results.
 * Resolves with runs in program order; throws JudgeUnavailableError when Judge0 cannot
 * be reached, refuses the batch, or has not finished every program before deadlineMs.
 */
export async function runBatch(programs, { url, languageId, headers = {}, deadlineMs = 20000, pollMs = 300 }) {
  const deadline = Date.now() + deadlineMs;
  const base = url.replace(/\/+$/, '');
  const json = { 'Content-Type': 'application/json', ...headers };

  const created = await call(`${base}/submissions/batch?base64_encoded=true`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({
      submissions: programs.map((p) => ({ language_id: languageId, source_code: toB64(p.source_code), stdin: toB64(p.stdin) })),
    }),
  }, deadline);
  if (!Array.isArray(created) || created.length !== programs.length || created.some((c) => !c?.token)) {
    throw new JudgeUnavailableError(`judge0 refused the batch: ${JSON.stringify(created).slice(0, 200)}`);
  }
  const tokens = created.map((c) => c.token);

  const query = `tokens=${tokens.join(',')}&base64_encoded=true&fields=${FIELDS}`;
  while (Date.now() < deadline) {
    const { submissions } = await call(`${base}/submissions/batch?${query}`, { headers }, deadline);
    if (!Array.isArray(submissions) || submissions.length !== tokens.length) {
      throw new JudgeUnavailableError('judge0 returned an unexpected batch');
    }
    if (submissions.every((s) => s?.status?.id > 2)) {
      const byToken = new Map(submissions.map((s) => [s.token, s]));
      return { runs: tokens.map((t) => toRun(byToken.get(t) ?? {})), tokens };
    }
    await sleep(Math.min(pollMs, Math.max(0, deadline - Date.now())));
  }
  throw new JudgeUnavailableError(`judge0 did not finish within ${deadlineMs} ms`);
}
