import { MONGODB_URI } from '../config.js';
import { connect, disconnect } from '../db.js';
import { upsertExamQuestions } from './exam.js';

await connect(MONGODB_URI);
try {
  console.log(`exam questions written: ${await upsertExamQuestions()}`);
} finally {
  await disconnect();
}
