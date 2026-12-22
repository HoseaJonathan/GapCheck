import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { seed } from '../seed/seed.js';
import { upsertExamQuestions } from '../seed/exam.js';
import { examMcq } from '../seed/data/exams/helpers.js';
import { examQuestions } from '../seed/data/exams/index.js';
import { questions as diagnostic } from '../seed/data/questions.js';
import { modulesByLevel } from '../seed/data/modules.js';
import { paths } from '../seed/data/paths.js';
import { hash } from '../../../client/src/i18n/content.js';
import { en as enNew } from '../../../client/src/i18n/content/exam-new.js';
import { en as enBeginner } from '../../../client/src/i18n/content/exam-beginner.js';
import { en as enIntermediate } from '../../../client/src/i18n/content/exam-intermediate.js';
import { examMcqIds, listExam, listPublished } from '../services/questions.js';
import { setupTestDb, login } from './helpers.js';

const probe = () => examMcq('new', {
  slug: 'exam-probe', title: 'p', difficulty: 'easy', bloom_level: 'remember', tags: ['dom'], description: 'p',
  options: [{ key: 'a', text: 'x' }, { key: 'b', text: 'y' }], correct_answer: 'a',
});

describe('exam bank', () => {
  const { app } = setupTestDb(seed);

  it('exam questions stay out of the diagnostic and GET /questions', async () => {
    const created = await Question.create(probe());
    try {
      const token = await login(app, 'hosea@gapcheck.test');
      const res = await request(app).get('/questions').set({ Authorization: `Bearer ${token}` });
      assert.equal(res.body.questions.length, 15);
      assert.ok((await listPublished()).every((q) => q.slug !== 'exam-probe'));
      assert.ok((await listExam('new')).some((q) => q.slug === 'exam-probe'));
      assert.ok((await listExam('beginner')).every((q) => q.slug !== 'exam-probe'));
      assert.ok((await examMcqIds()).map(String).includes(String(created._id)));
    } finally {
      await Question.deleteOne({ _id: created._id });
    }
  });

  it('upsertExamQuestions is repeatable and leaves other data alone', async () => {
    const before = [await User.countDocuments(), await Submission.countDocuments()];
    await upsertExamQuestions([probe()]);
    const count = await Question.countDocuments();
    await upsertExamQuestions([{ ...probe(), title: 'changed' }]);
    assert.equal(await Question.countDocuments(), count);
    assert.equal((await Question.findOne({ slug: 'exam-probe' }).lean()).title, 'changed');
    assert.deepEqual([await User.countDocuments(), await Submission.countDocuments()], before);
    await Question.deleteOne({ slug: 'exam-probe' });
  });
});

// What each finished exam must hold: [multiple choice, coding, total points].
const EXPECT = { new: [12, 6, 240], beginner: [18, 6, 360], intermediate: [14, 6, 320] };
const READY = ['new', 'beginner', 'intermediate'];
const english = { ...enNew, ...enBeginner, ...enIntermediate };

describe('exam content', () => {
  for (const level of READY) {
    it(`${level} exam: counts, points, coverage and translations`, () => {
      const qs = examQuestions.filter((q) => q.exam_level === level);
      const mcqs = qs.filter((q) => q.type === 'mcq');
      const codes = qs.filter((q) => q.type === 'code');
      const [m, c, total] = EXPECT[level];
      assert.deepEqual([mcqs.length, codes.length, qs.reduce((n, q) => n + q.points, 0)], [m, c, total]);

      for (const mod of modulesByLevel[level]) {
        const own = mcqs.filter((q) => q.slug.startsWith(`exam-${level}-m${String(mod.order).padStart(2, '0')}-`));
        assert.equal(own.length, 2, `module ${mod.order}`);
        assert.ok(own.every((q) => q.tags[0] === mod.topic && q.bloom_level === mod.bloom_level), `module ${mod.order}`);
      }
      for (const step of paths.find((p) => p.level === level).steps) {
        assert.equal(codes.filter((q) => q.tags[0] === step.topic).length, 2, step.topic);
      }
      for (const q of codes) {
        assert.equal(q.test_cases.filter((t) => t.is_hidden).length, 1, q.slug);
        assert.ok(q.test_cases.length >= 4 && q.requirements.length >= 2 && q.requirements.length <= 4, q.slug);
        assert.ok(q.base_code.includes('module.exports') && q.sample.request && q.sample.expected, q.slug);
      }
      for (const q of mcqs) assert.ok(q.options.length === 4 && q.options.some((o) => o.key === q.correct_answer), q.slug);

      const used = new Set([
        ...diagnostic.map((q) => q.description),
        ...Object.values(modulesByLevel).flat().flatMap((x) => x.quiz.map((i) => i.question)),
      ]);
      for (const q of qs) {
        assert.equal(used.has(q.description), false, `${q.slug} repeats existing text`);
        for (const source of [q.title, q.description, ...(q.requirements ?? [])]) {
          assert.ok(english[hash(source)], `${q.slug}: no English for "${source}"`);
        }
      }
    });
  }

  it('slugs are unique across both banks', () => {
    const slugs = [...diagnostic, ...examQuestions].map((q) => q.slug);
    assert.equal(new Set(slugs).size, slugs.length);
  });
});
