/**
 * Every final exam question, New first. Kept apart from the diagnostic bank in
 * ../questions.js: nothing here may repeat a diagnostic question, a module quiz
 * item or a module code example.
 */
import { newExam } from './new.js';
import { beginnerExam } from './beginner.js';
import { intermediateExam } from './intermediate.js';

export const examQuestions = [...newExam, ...beginnerExam, ...intermediateExam];
