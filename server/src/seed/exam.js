import Question from '../models/Question.js';
import { examQuestions } from './data/exams/index.js';

/**
 * Adds or updates the final exam questions in an existing database, matched by
 * slug. Unlike seed(), it deletes nothing, so it is safe next to real
 * respondents' data. Resolves to the number of questions written.
 */
export async function upsertExamQuestions(list = examQuestions) {
  // One at a time and in order: _id order is the order questions are served in.
  for (const q of list) {
    await Question.updateOne({ slug: q.slug }, { $set: q }, { upsert: true, runValidators: true });
  }
  return list.length;
}
