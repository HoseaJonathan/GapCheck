import { POINTS } from '../../../scoring.js';

/**
 * Builders for final exam questions. `exam_level` keeps them out of the
 * diagnostic, and points follow difficulty exactly as in the diagnostic bank.
 */
const build = (type) => (level, q) => ({
  type, exam_level: level, is_published: true, ...q, points: POINTS[q.difficulty],
});

export const examMcq = build('mcq');
export const examCode = build('code');
