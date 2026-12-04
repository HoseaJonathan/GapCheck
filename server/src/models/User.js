import mongoose from 'mongoose';

// acceptance_rate is deliberately absent: it is derived from submissions, so storing it would go stale.
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    // Stored lowercased so Hosea@x and hosea@x cannot become two accounts.
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password_hash: { type: String, required: true },
    // null = has not finished a diagnostic yet; Mongoose needs null listed explicitly in an enum.
    level: { type: String, enum: [null, 'new', 'beginner', 'intermediate'], default: null },
    diagnostic_status: { type: Boolean, default: false },
    // Admin level simulator (dev/demo): which level's experience the admin previews.
    // Deliberately apart from `level`, which only finishSession() writes from a real
    // sitting. Read only through levelsOf(), which ignores it for anyone not an admin
    // and when ADMIN_ENABLED is off. null = no simulation.
    simulated_level: { type: String, enum: [null, 'new', 'beginner', 'intermediate'], default: null },
    // 'admin' is the dev/demo account only (see ADMIN_ENABLED); register never sets it.
    role: { type: String, enum: ['learner', 'admin'], default: 'learner' },
    profile: {
      display_name: String,
      initials: String,
    },
    statistics: {
      streak_days: { type: Number, default: 0 },
      bonus_points: { type: Number, default: 0 },
    },
  },
  { collection: 'users', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } },
);

export default mongoose.model('User', userSchema);
