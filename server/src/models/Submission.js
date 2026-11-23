import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    question_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    // Optional: module practice (sub-project 3) submits outside any assessment session.
    session_id: { type: mongoose.Schema.Types.ObjectId, ref: 'AssessmentSession' },
    submitted_code: String,
    answer: String,
    language_id: Number,
    // Server-only. Judge0 has no authentication on 127.0.0.1:2358 and a token unlocks that
    // run's stdin there, so tokens would reveal hidden test cases: never selected, never serialised.
    judge0_token: { type: String, select: false },
    // One token per test case (Judge0 batch). judge0_token stays for seeded and fake-judge rows.
    judge0_tokens: { type: [String], default: undefined, select: false },
    verdict: { type: String, enum: ['Accepted', 'Wrong Answer', 'Runtime Error', 'Time Limit Exceeded'], required: true },
    runtime_ms: Number,
    memory_kb: Number,
    passed_cases: { type: Number, default: 0 },
    total_cases: { type: Number, default: 0 },
    cases: [mongoose.Schema.Types.Mixed],
    // Shown to the student on Runtime Error: cleaned crash report of a visible case (never a hidden one).
    error_message: String,
    points_earned: { type: Number, default: 0 },
    submitted_at: { type: Date, required: true, default: Date.now },
  },
  {
    collection: 'submissions',
    // A freshly created document still holds the tokens; keep them out of every API response.
    toJSON: {
      transform: (doc, ret) => {
        delete ret.judge0_token;
        delete ret.judge0_tokens;
        return ret;
      },
    },
  },
);

submissionSchema.index({ user_id: 1, submitted_at: 1 });
submissionSchema.index({ session_id: 1, question_id: 1 });

export default mongoose.model('Submission', submissionSchema);
