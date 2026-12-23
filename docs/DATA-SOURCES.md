# Gap Check — where every number comes from

Every figure the learner sees (Overview, Progress, Result, Settings) and the code that produces it. Paths are relative to the repo root. All of it is computed on the server; the client only displays it (the EN/ID switch changes wording, never values).

## 1. The raw data (MongoDB collections)

| Collection | Model | What it holds |
|---|---|---|
| `questions` | `server/src/models/Question.js` | The question bank: difficulty, `points`, `tags` (= topics), `bloom_level`, answer key. |
| `assessment_sessions` | `AssessmentSession.js` | One row per sitting (`diagnostic` / `checkpoint`), the served `question_ids`, and a **`result` snapshot** (`earned`, `possible`, `percentage`, `level`) written when the sitting finishes. |
| `submissions` | `Submission.js` | One row per answer: `verdict`, `passed_cases` / `total_cases`, **`points_earned`**, timing. |
| `modules`, `learning_paths` | `Module.js`, `LearningPath.js` | Lesson content and the path per level. |
| `progress` | `Progress.js` | One row per learner and module: `state` (`in_progress` / `completed`) and `percent_complete`. |
| `quiz_attempts` | `QuizAttempt.js` | Module quiz attempts (`score`, `passed`). |
| `users` | `User.js` | `level`, `profile`, `statistics.streak_days`, `statistics.bonus_points`, admin `simulated_level`. |

Demo data comes from `server/src/seed/` (`seed.js`, `data/*.js`). Reseeding wipes and rebuilds everything.

## 2. Points and score (the assessment)

**Points per question** — `server/src/scoring.js`
- Easy = 10, Medium = 20, Hard = 30 (`POINTS`; stored on each question as `points`).
- Multiple choice: all or nothing.
- Code question: if the run timed out or crashed, 0. Otherwise `round(points × passed_cases / total_cases)` (partial credit; `PARTIAL_CREDIT = true`).
- The result is stored on the submission as `points_earned` when it is graded (`services/sessions.js`).

**Weighted score (%)** — `classify()` in `scoring.js`
- Uses the best submission per question (`bestSubmissions()` in `analytics.js`: most points, earliest on a tie).
- `percentage = earned points ÷ possible points of the served questions × 100`. Unanswered questions count as 0.
- Saved as `assessment_sessions.result` when the sitting finishes, so history does not change when the question bank is edited.
- Shown on Overview and Progress as the **latest finished sitting**.

**Level** — thresholds in `scoring.js`
- New: 0–40 · Beginner: 41–70 · Intermediate: 71–100.
- Written to `users.level` only when a real sitting finishes (`finishSession()`).

**"You are 13.1 points from Intermediate"** — `pointsToNext()` in `services/views.js`
- These are percentage points, not question points: `next edge (41 or 71) − percentage`, rounded to 1 decimal. At Intermediate there is no next level, so the sentence changes.

## 3. Skill analysis

**Accuracy by topic** — `topicAccuracy()` in `analytics.js`
- Topic = a question's `tags`; a question counts once per tag.
- `accuracy = points earned ÷ points possible` for that tag, in the sitting being analysed (`services/analysis.js` → latest sitting with a question set).
- A topic is **solid** at ≥ 0.75 (`SOLID_TOPIC_THRESHOLD`) and a **gap** below 0.5 (`GAP_TOPIC_THRESHOLD`), both in `server/src/config.js`.
- Status: `unanswered` (nothing sent), `limited` (< 2 answered, `MIN_TOPIC_EVIDENCE`), `assessed`.
- **Weakest topic** = the lowest-accuracy topic that was actually answered (`weakestAnswered()`); an unanswered topic is never called weakest.
- **Recommended module** = first available module of that topic on the learner's path (`calloutModule()` in `services/analysis.js`).

**Score progression** — `getProgress()` in `services/views.js`
- One point per finished sitting, oldest first, labelled "Diagnostic n" / "Checkpoint n" (`sessionLabels()`), with the change from the previous one (`delta_from_previous`).
- Intermediate threshold line = 71 (`THRESHOLDS.beginner + 1`).
- Bloom breakdown is still computed on the server (`bloomBreakdown()`), but the Overview no longer shows it.

**Summary sentences** ("Topic X is solid…", "still holding your score back…", "Your weakest topic right now is…") are built in `narrative()` in `analytics.js`. The server writes them in Indonesian; the client translates them (`client/src/i18n/content.js`).

## 4. Learning progress

- **Modules completed / total** — `progress` rows with `state = completed`, counted on the learner's current path (`getProgress()`). Completions on a path the learner has left are reported separately (`modules_completed_other`).
- **Module progress %** — set by `services/modules.js`: **50** when the module is opened (`startModule`), **100** when its quiz is passed.
- **Quiz pass** — at least 70% correct (`QUIZ_PASS_THRESHOLD` in `config.js`). Retries are unlimited; only a pass completes the module.
- **Locked / open** — computed, never stored: a module opens when the module before it (`requires`) is completed (`learning.js` `lockStates()`).
- **Reassessment unlock** — `retakeFor()` in `services/progression.js`: finish enough modules of the weak step first ("Complete N more modules…"). Admins are always allowed.
- **Next up** — `nextUp()` in `services/views.js`: weakest topic → first unfinished module of that topic.
- **Acceptance rate** — Submissions with verdict `Accepted` ÷ all of the learner's submissions (`acceptanceRate()`), module practice included.
- **Recent submissions** — the learner's last 10 rows in `submissions`.

## 5. Daily Puzzle, streak and bonus points — read this one carefully

| Where it shows | Source |
|---|---|
| Puzzle page, Overview puzzle card, header streak | `puzzle_attempts` (`server/src/models/PuzzleAttempt.js`), computed in `server/src/services/puzzle.js` |
| Settings → Learning: **Streak**, **Bonus points** | `users.statistics.streak_days` / `bonus_points` — a copy of the same figures, rewritten every time the puzzle is read or answered |

Spec: `docs/superpowers/specs/2026-12-23-daily-puzzle-design.md` (decision A6).

- **Puzzle day** — the calendar date in Asia/Jakarta (WIB); it resets at 00:00 WIB (`puzzleDate()` in `server/src/puzzle.js`).
- **Which question** — one quiz item from a module the learner **completed** (`progress.state = completed`). Picked at random when the puzzle is first opened that day and stored as that day's `puzzle_attempts` row, so it never changes during the day. Items of the weakest topic of the latest diagnostic count twice; items shown in the last 14 days are skipped unless nothing else is left (`pickItem()`). No completed module → no puzzle.
- **Answer** — once per day. Right = **10 bonus points**, wrong = 0. The key and explanation are only sent after answering.
- **Streak** — consecutive days with an answered puzzle (right or wrong), ending today, or yesterday while today is still open (`streakDays()`). A day opened but not answered counts as missed and resets the streak to 0. Bonus points are kept.
- **Week strip** — the last seven days, oldest first; a day is filled when its puzzle was answered.
- **Total bonus / bonus by topic** — sum of `puzzle_attempts.bonus_points`, overall and per `topic`.

**Bonus points never change the level.** `classify()` ignores them on purpose, so a level cannot be earned by grinding puzzles.

## 6. Admin level simulator

An admin can preview New / Beginner / Intermediate. It is stored as `users.simulated_level` and only changes what is *displayed* (path, locks, labels) via `levelsOf()` in `services/admin.js`. It never alters scores, sessions or `users.level`; the profile shows "simulated; actual: …".

## 7. Quick reference — "where does X come from?"

| Shown value | Source |
|---|---|
| Weighted score | latest `assessment_sessions.result.percentage` |
| Level | `users.level` (real) or `simulated_level` (admin preview) |
| Points to next level | percentage points to 41 / 71 |
| Topic accuracy | `submissions.points_earned` ÷ `questions.points`, grouped by `questions.tags` |
| Score progression | all finished `assessment_sessions` |
| Modules completed | `progress.state = completed` |
| Acceptance rate | `submissions.verdict` |
| Daily puzzle, streak, bonus | `puzzle_attempts` via `server/src/services/puzzle.js` |
| Streak, bonus (Settings) | `users.statistics` (copy of the above) |
