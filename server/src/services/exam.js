import { countedSubmissions, topicAccuracy } from '../analytics.js';
import { GAP_TOPIC_THRESHOLD } from '../config.js';
import { HttpError } from '../errors.js';
import AssessmentSession from '../models/AssessmentSession.js';
import LearningPath from '../models/LearningPath.js';
import Module from '../models/Module.js';
import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import { expireIfDue } from './sessions.js';

/**
 * One finished final exam, per topic. No per-question list and nothing that
 * says which answer was right: the exam can be retaken without limit.
 * A topic below the gap edge links the modules that teach it.
 */
export async function getExamResult(userId, sessionId) {
  let session = await AssessmentSession.findById(sessionId);
  if (!session) throw new HttpError(404, 'unknown_session');
  if (String(session.user_id) !== String(userId)) throw new HttpError(403, 'forbidden_session');
  if (session.status === 'in_progress') {
    // Lazy timeout (A7): looking at an overdue exam finishes it.
    if (!(await expireIfDue(session))) throw new HttpError(409, 'session_in_progress');
    session = await AssessmentSession.findById(sessionId);
  }
  if (session.kind !== 'final') throw new HttpError(404, 'not_an_exam');

  const [questions, subs, path] = await Promise.all([
    Question.find({ _id: { $in: session.question_ids } }).select('+correct_answer').lean(),
    Submission.find({ session_id: session._id }).lean(),
    LearningPath.findOne({ level: session.exam_level }).select('_id').lean(),
  ]);
  const modules = path
    ? await Module.find({ path_id: path._id }).select('order title topic').sort({ order: 1 }).lean()
    : [];
  const topics = topicAccuracy(questions, countedSubmissions(session, questions, subs)).map((t) => ({
    topic: t.topic,
    accuracy: t.accuracy,
    modules: t.accuracy < GAP_TOPIC_THRESHOLD
      ? modules.filter((m) => m.topic === t.topic).map(({ _id, order, title }) => ({ _id, order, title }))
      : [],
  }));

  const { earned, possible, percentage, passed, level } = session.result;
  return {
    session_id: session._id,
    exam_level: session.exam_level,
    earned, possible, percentage, passed, level,
    taken_at: session.started_at,
    topics,
  };
}
