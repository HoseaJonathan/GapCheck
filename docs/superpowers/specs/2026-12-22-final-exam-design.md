# Final exam per learning path

Date: 2026-12-22
Status: written design, waiting for review
Branch: `revision-1.0`

## Intent

Each of the three learning paths (New, Beginner, Intermediate) ends with a final
exam. A learner who passes moves up one level. The route becomes:

    diagnostic (once) -> modules of the current path -> final exam -> next level

The exam replaces the checkpoint reassessment (DECISIONS A4). The checkpoint
reuses the diagnostic questions, and the modules teach close to some of their
answers. The exam uses questions the learner has not seen.

## Goals

- One exam per path, covering every module and every step of that path.
- Passing moves New to Beginner and Beginner to Intermediate. Passing the
  Intermediate exam marks that path complete.
- The level cannot be earned by guessing or by multiple choice alone.
- Reuse the assessment screen, session, timer, scoring and Judge0 pipeline.

## Non-goals

- Exams per module (every module already has a quiz with a 70% pass).
- Certificates, random question pools, an exam authoring screen.
- Any change to the diagnostic, its thresholds or `classify()`.

## Anti-goals

The feature has failed if an exam repeats a diagnostic or module quiz question,
if an answer key can be worked out from what the app shows, or if Daily Puzzle
points count toward an exam.

## Approaches considered

| Approach | Trade-off | Result |
|---|---|---|
| A. Exam per path, moves the level up, replaces the checkpoint | Clear route and unseen questions; a level can now come from an exam, and the diagnostic/checkpoint comparison disappears | **Chosen** |
| B. Exam per path marks completion only; levels stay with diagnostic and checkpoint | Method unchanged; the reused-question weakness stays | Rejected |
| C. Exam per module | Duplicates the module quiz | Rejected |

For the build: extend the existing assessment session with a `final` kind
(chosen), rather than a separate exam feature with its own collection and
screens, which would repeat the timer, submission and Judge0 handling.

## Exam content

| Exam | Multiple choice | Coding | Total points | Multiple choice alone | Code points needed to pass |
|---|---|---|---|---|---|
| New | 12 x 10 | 6 x 20 | 240 | 50% | at least 48 of 120 |
| Beginner | 18 x 10 | 6 x 30 | 360 | 50% | at least 72 of 180 |
| Intermediate | 14 x 10 | 6 x 30 | 320 | 43.75% | at least 84 of 180 |

- Two multiple choice questions per module, two coding tasks per step.
- `difficulty` follows points: 10 easy, 20 medium, 30 hard.
- Every question carries `tags` with the step's topic, and a `bloom_level` no
  higher than the highest of the module it covers.
- The set is fixed: every published question of that exam level, ordered as the
  diagnostic orders them.
- In all: 44 multiple choice and 18 coding questions. Each coding task needs test
  cases, a driver and a reference solution, like the diagnostic ones.

Proposed coding tasks. Check each against the module code examples before
writing it, and replace any that is close.

| Exam | Step | Task 1 | Task 2 |
|---|---|---|---|
| New | JavaScript basics | Turn a list of score strings into grade labels, rejecting non-numbers | List the fields of a form object that have the wrong type |
| New | DOM | Render a list of items into a container and mark the empty case | Wire a button so each click updates a counter and disables it at a limit |
| New | Array methods | Return the names of the top N scorers | Merge two lists by id, keeping the newer record |
| Beginner | Async | Fetch a user, then their orders, with a fallback when the second call fails | Wrap a callback-style function so it returns a Promise |
| Beginner | REST API | Express handler that validates a body and answers 201 or 400 | Handler for one item by id that answers 200, 400 or 404 |
| Beginner | React state | Reducer for loading, success and error state | Derive the visible list and empty message from items and a search term |
| Intermediate | Async | Run tasks with at most N in flight | Share one in-flight request between callers asking for the same key |
| Intermediate | Express | Controller that maps service errors to status codes | Middleware that limits requests per client within a time window |
| Intermediate | React data | Apply only the newest request's result when answers arrive out of order | Cache responses by URL and report which entries are stale |

The New DOM step has one module and gets two coding tasks, so both must stay
within what that module teaches.

**Constraint:** Judge0 runs plain Node. It cannot render React, so the React
tasks test state and data logic as plain functions. React itself is covered by
multiple choice.

## Rules

**Opening.** The exam of the learner's level opens when every module of that
path is completed (quiz passed). Preview and review paths have no exam. A
learner who was placed at a level never needs the exams below it. Learners who
have already completed their path get the exam as soon as this ships.

**Session.** Kind `final`, chosen by the server as today. 60 minutes
(`SESSION_DURATION_SECONDS`), to be confirmed by a timed trial of the
Beginner exam, the longest one. At the time limit the session finishes and is
graded on what was submitted; unanswered questions score 0. One open session per
user, resumable. Admins may open the exam of their effective level without
completing modules; an admin's pass does not change a simulated level.

**Answers.**

- Coding: same feedback and partial credit as the diagnostic (I6, A1); the best
  submission per question counts.
- Multiple choice: the **last** answer counts, and no response ever says whether
  it was right. Without this, a learner could resubmit options until accepted.
- Exam multiple choice never appears with a verdict or points in the submission
  list or in Recent submissions. Keys and explanations are never sent.

**Passing.** `earned * 100 >= possible * 70`, compared on whole points, never on
the rounded percentage. The constant is `FINAL_EXAM_PASS_THRESHOLD`. Note that
this differs from classification, where exactly 70% is still Beginner.

**Outcome.** A pass raises `users.level` by one. A fail changes nothing. Retakes
are unlimited with no waiting period. A level never goes down, and the
diagnostic cannot be retaken.

**Exam result.** Its own view: score, pass or fail, the new level, accuracy per
topic and links to the modules of weak topics. No per-question list.

**Gap analysis stays diagnostic.** Weak topics, flagged modules, Bloom levels
and the existing result page keep reading the latest diagnostic or checkpoint
session, never an exam.

## What changes on existing screens

The level and the diagnostic score can now disagree (a learner who passed an
exam is Beginner with a New-band score). So:

| Place | Today | After |
|---|---|---|
| Overview headline | "You are N points from Beginner" | "N modules left before your New final exam", "Your final exam is open", or "Intermediate path complete" |
| Score track, Progress score tile | Weighted score and distance to next level | Labelled as diagnostic score; distance replaced by exam status |
| Diagnostic result | Distance to next level | Says the next level is reached through the final exam |
| Score over time | Diagnostic and checkpoints | Diagnostic and old checkpoints only; exam attempts listed separately, since the scores are not comparable |
| Path overview | No exam | Exam block after the steps: modules left, open, or passed |
| Modules cards, preview notes, locked module notice | "assessment" / "reassessment" places you there | "pass the final exam" of the level below |
| "Reassess" step and button | Checkpoint | Final exam |

The headline change departs from the Figma mockup.

## Data and API

- `questions.exam_level`: `new` / `beginner` / `intermediate`, or null for
  diagnostic questions. The diagnostic and `GET /questions` must exclude
  questions that have it.
- `assessment_sessions`: `kind` gains `final`; add `exam_level` and
  `result.passed`. `result.level` is the level after the attempt. Existing
  `checkpoint` sessions are kept; no new ones are created. A checkpoint still
  open when this ships finishes under the old rules.
- No new collection. "Intermediate path complete" means a passed `final` session
  with `exam_level: intermediate`.
- `POST /sessions`, `/submit` and finish keep their shape. The retake object
  keeps `{ allowed, kind, reason }` with `kind` now `diagnostic` or `final`.
- New: `GET /sessions/:id/result` for the exam result view, own sessions only.
- `retakeEligibility` is replaced: no finished session means diagnostic;
  otherwise final, when the current path is complete and, for Intermediate, not
  yet passed; otherwise locked with the number of modules left.

## Testing

- Unit: pass boundary just below, at and above 70% for each exam total;
  eligibility in each state.
- API: exam questions never appear in the diagnostic or `GET /questions`;
  multiple choice responses and lists carry no verdict; last answer counts; a
  pass raises the level once, a fail does not; another user's result is 403.
- Existing checkpoint and retake tests are rewritten to the new rules.
- Every reference solution passes all its test cases on Judge0.

## Effect on the thesis

- BAB 3: use case "Take final exam" in place of "Retake assessment", activity
  diagram for the exam, tables `questions` and `assessment_sessions`, black box
  cases.
- `docs/DECISIONS.md`: rewrite A4 and record the headline departure.
- BAB 4 can no longer show improvement by comparing diagnostic and checkpoint
  scores. If that comparison is part of the evaluation plan, this design needs
  an extra diagnostic retake that records a score without changing the level.
- Threats to validity: fixed questions with unlimited retakes make later passes
  weaker evidence; per-topic accuracy after a failed attempt gives partial hints;
  a level may come from two different instruments.

## Left to the builder

Question wording and test cases, driver code (including how the DOM task is
simulated), layout of the exam block and result view, and Indonesian and English
interface text.
