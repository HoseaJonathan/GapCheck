import { JUDGE_MODE, JUDGE0_AUTH_HEADERS, JUDGE0_LANGUAGE_ID, JUDGE0_URL } from '../config.js';
import { JudgeUnavailableError } from './errors.js';
import { fakeJudge0 } from './fakeJudge0.js';
import { gradeRuns } from './grade.js';
import { runBatch } from './judge0Client.js';
import { buildProgram } from './program.js';

export { JudgeUnavailableError };

const judge0Options = () => ({ url: JUDGE0_URL, languageId: JUDGE0_LANGUAGE_ID, headers: JUDGE0_AUTH_HEADERS });

/**
 * Grades code against every test case of the question, hidden ones included.
 * Throws JudgeUnavailableError when Judge0 cannot give a verdict.
 */
export async function judge(question, code) {
  if (JUDGE_MODE === 'fake') {
    return { ...fakeJudge0(question, code), error_message: null, judge0_tokens: [] };
  }
  const testCases = question.test_cases || [];
  const source_code = buildProgram(question.slug, code);
  const { runs, tokens } = await runBatch(testCases.map((c) => ({ source_code, stdin: c.stdin })), judge0Options());
  return { ...gradeRuns(testCases, runs), judge0_tokens: tokens };
}

/** Indirection so tests can swap the judge without a mocking library. */
export const judgeRef = { judge };

/** For /health and the start-up check: which judge is used and, for Judge0, whether it answers. */
export async function judgeStatus() {
  if (JUDGE_MODE === 'fake') return { mode: 'fake', reachable: null };
  try {
    const res = await fetch(`${JUDGE0_URL.replace(/\/+$/, '')}/about`, {
      headers: JUDGE0_AUTH_HEADERS,
      signal: AbortSignal.timeout(1500),
    });
    return { mode: 'judge0', reachable: res.ok };
  } catch {
    return { mode: 'judge0', reachable: false };
  }
}
