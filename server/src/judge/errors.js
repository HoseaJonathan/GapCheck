/**
 * The judge could not grade the code (Judge0 down, too slow, or failing internally).
 * Never a verdict: the submission is not stored and the student may send it again.
 */
export class JudgeUnavailableError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'JudgeUnavailableError';
  }
}
