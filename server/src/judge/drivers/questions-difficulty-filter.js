// stdin: request path, e.g. /questions?difficulty=medium. The question promises ./questions-data.
// Output: "200:all" | "200:filtered" | "200:other" for status 200, the bare status otherwise,
// "no-response" when the handler never answers.
// The only draft is 'hard', a difficulty no test case filters by: requirement 2 does not mention
// is_published, so a handler that filters drafts only without a parameter must also pass.
const QUESTIONS = [
  { slug: 'var-let-const', difficulty: 'easy', is_published: true },
  { slug: 'dom-query', difficulty: 'easy', is_published: true },
  { slug: 'array-utils', difficulty: 'medium', is_published: true },
  { slug: 'toggle-class', difficulty: 'medium', is_published: true },
  { slug: 'group-by-key', difficulty: 'hard', is_published: true },
  { slug: 'draft-hard', difficulty: 'hard', is_published: false },
];
__provide('questions-data.js', `module.exports = ${JSON.stringify(QUESTIONS)};`);

const express = require('express');
const router = __loadSolution();
const app = express();
app.use(router);

const path = __readInput().trim();
const difficulty = new URL(path, 'http://judge.local').searchParams.get('difficulty');
const published = QUESTIONS.filter((q) => q.is_published);
// Order is not graded: the requirement is which questions come back.
const sameSet = (body, expected) => {
  if (!Array.isArray(body)) return false;
  const key = (list) => JSON.stringify(list.map((q) => q && q.slug).sort());
  return body.length === expected.length && key(body) === key(expected);
};

__inject(app, path).then((res) => {
  if (!res) return __finish('no-response');
  if (res.status !== 200) return __finish(String(res.status));
  let body;
  try { body = JSON.parse(res.body); } catch { return __finish('200:other'); }
  if (difficulty === null && sameSet(body, published)) return __finish('200:all');
  if (difficulty !== null && sameSet(body, published.filter((q) => q.difficulty === difficulty))) return __finish('200:filtered');
  return __finish('200:other');
});
