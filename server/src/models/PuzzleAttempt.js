import mongoose from 'mongoose';

/*
 * One row per learner per puzzle day (WIB). Created when the day's puzzle is first
 * opened, so the item stays fixed for the whole day; filled in when it is answered.
 * The item itself is referenced, not copied: (module_id, item_index) into module.quiz.
 * A row with answered_at null is a day the puzzle was opened but not answered.
 */
const puzzleAttemptSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    module_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
    item_index: { type: Number, required: true },
    // Copied from the module when served, for bonus-by-topic and history.
    topic: { type: String, required: true },
    served_at: { type: Date, required: true },
    chosen: { type: String, default: null },
    correct: { type: Boolean, default: null },
    bonus_points: { type: Number, default: 0 },
    answered_at: { type: Date, default: null },
  },
  { collection: 'puzzle_attempts' },
);

// One puzzle per learner per day; also the index every history read uses.
puzzleAttemptSchema.index({ user_id: 1, date: 1 }, { unique: true });

export default mongoose.model('PuzzleAttempt', puzzleAttemptSchema);
