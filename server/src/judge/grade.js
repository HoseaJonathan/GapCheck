import { EXECUTION_CEILING_MS } from '../config.js';
import { extractErrorMessage } from './errorMessage.js';
import { JudgeUnavailableError } from './errors.js';

// Judge0 status ids (GET /statuses). 4 cannot happen because expected_output is never sent;
// it is treated like a mismatch anyway.
const ACCEPTED = 3;
const WRONG_ANSWER = 4;
const TIME_LIMIT_EXCEEDED = 5;
const FIRST_ERROR = 6; // Compilation Error
const LAST_ERROR = 12; // Runtime Error (Other)

export const HIDDEN_CRASH_MESSAGE = 'Kode crash pada kasus uji tersembunyi.';
const SILENT_CRASH_MESSAGE = 'Kode berhenti dengan error tanpa pesan.';

function outcomeOf(testCase, run) {
  if (run.statusId === ACCEPTED || run.statusId === WRONG_ANSWER) {
    return String(run.stdout ?? '').trimEnd() === String(testCase.expected_output ?? '').trimEnd() ? 'pass' : 'wrong';
  }
  if (run.statusId === TIME_LIMIT_EXCEEDED) return 'tle';
  if (run.statusId >= FIRST_ERROR && run.statusId <= LAST_ERROR) return 'crash';
  // 1/2 (still running), 13 Internal Error, 14 Exec Format Error, or anything new: not a verdict.
  throw new JudgeUnavailableError(`judge0 status ${run.statusId}`);
}

/** Verdict and per-case results for one submission; runs are in test_cases order. */
export function gradeRuns(testCases, runs) {
  if (runs.length !== testCases.length) throw new JudgeUnavailableError('result count does not match test cases');

  const results = testCases.map((testCase, i) => {
    const run = runs[i];
    const outcome = outcomeOf(testCase, run);
    // Without cgroups Judge0 cannot measure the time of a killed program, so a TLE reports the ceiling.
    const runtime_ms = outcome === 'tle' ? EXECUTION_CEILING_MS : Math.round((run.timeSec ?? 0) * 1000);
    return { testCase, run, outcome, runtime_ms };
  });

  const has = (outcome) => results.some((r) => r.outcome === outcome);
  let verdict = 'Wrong Answer';
  if (results.every((r) => r.outcome === 'pass')) verdict = 'Accepted';
  else if (has('tle')) verdict = 'Time Limit Exceeded';
  else if (has('crash')) verdict = 'Runtime Error';

  let error_message = null;
  if (verdict === 'Runtime Error') {
    // Only a visible case may explain the crash: a hidden case's output could reveal its input.
    const visibleCrash = results.find((r) => r.outcome === 'crash' && !r.testCase.is_hidden);
    error_message = visibleCrash
      ? extractErrorMessage(visibleCrash.run.stderr) ?? SILENT_CRASH_MESSAGE
      : HIDDEN_CRASH_MESSAGE;
  }

  return {
    verdict,
    runtime_ms: Math.max(0, ...results.map((r) => r.runtime_ms)),
    memory_kb: Math.max(0, ...results.map((r) => r.run.memoryKb ?? 0)),
    passed_cases: results.filter((r) => r.outcome === 'pass').length,
    total_cases: testCases.length,
    cases: results.map((r) => ({ name: r.testCase.name, passed: r.outcome === 'pass', runtime_ms: r.runtime_ms })),
    error_message,
  };
}
