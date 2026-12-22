// English for the final exam questions. It lives on the server and is sent only
// with the responses that show exam text: in the client bundle anyone could read
// the exam before sitting it.
import { en as xNew } from './exam-new.js';
import { en as xBeginner } from './exam-beginner.js';
import { en as xIntermediate } from './exam-intermediate.js';

const EN = { ...xNew, ...xBeginner, ...xIntermediate };

/** The same hash as client/src/i18n/content.js: the client looks text up by it. */
const hash = (s) => {
  let x = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
  return x.toString(36);
};

/** { hash: English } for every string in `value` that is exam text; {} when none is. */
export function examTranslations(value, found = {}) {
  if (typeof value === 'string') {
    const key = hash(value);
    if (Object.hasOwn(EN, key)) found[key] = EN[key];
  } else if (Array.isArray(value) || (value && Object.getPrototypeOf(value) === Object.prototype)) {
    for (const v of Object.values(value)) examTranslations(v, found);
  }
  return found;
}
