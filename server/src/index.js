import { PORT, MONGODB_URI, JUDGE0_URL } from './config.js';
import { judgeStatus } from './judge/index.js';
import { connect } from './db.js';
import { createApp } from './app.js';

// Async throughout — BAB 2 argues the non-blocking event loop is why
// concurrent sessions work, so nothing here may block.
const start = async () => {
  try {
    await connect(MONGODB_URI);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  createApp().listen(PORT, async () => {
    console.log(`[gapcheck] API on http://localhost:${PORT}  (demo login: hosea@gapcheck.test / password123)`);
    const judge = await judgeStatus();
    if (judge.mode === 'fake') {
      console.warn('[gapcheck] JUDGE_MODE=fake: soal coding dinilai oleh penilai palsu, bukan Judge0.');
    } else if (!judge.reachable) {
      console.warn(`[gapcheck] Judge0 tidak terjangkau di ${JUDGE0_URL}. Soal coding akan membalas judge_unavailable `
        + 'sampai Judge0 menyala: jalankan "docker compose up -d --build" di root repo.');
    }
  });
};

start();
