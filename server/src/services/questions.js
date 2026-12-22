import Question from '../models/Question.js';

// Mongo cannot sort enum strings by meaning, so the order is applied in memory.
const DIFFICULTY_ORDER = { easy: 0, medium: 1, hard: 2 };

/**
 * Strips what must never leave the server. correct_answer is already excluded
 * by the schema (select:false); it is removed here too so a document loaded
 * with +correct_answer cannot leak through this path.
 */
export function toSafeQuestion(q) {
  const { correct_answer, test_cases, ...rest } = typeof q.toObject === 'function' ? q.toObject() : q;
  return {
    ...rest,
    test_cases: (test_cases || []).filter((c) => !c.is_hidden),
    hidden_case_count: (test_cases || []).filter((c) => c.is_hidden).length,
  };
}

async function published(filter) {
  const docs = await Question.find({ is_published: true, ...filter }).sort({ _id: 1 }).lean();
  return docs.sort((a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty]);
}

/**
 * The published diagnostic questions, easy -> medium -> hard, then by _id;
 * optionally one difficulty. `exam_level: null` also matches documents written
 * before the field existed.
 */
export function listPublished(difficulty) {
  return published({ exam_level: null, ...(difficulty !== undefined && { difficulty }) });
}

/** The published questions of one level's final exam, in the same order. */
export function listExam(level) {
  return published({ exam_level: level });
}

/** Ids of every final exam multiple-choice question, whose verdicts are never shown. */
export function examMcqIds() {
  return Question.find({ exam_level: { $ne: null }, type: 'mcq' }).distinct('_id');
}
