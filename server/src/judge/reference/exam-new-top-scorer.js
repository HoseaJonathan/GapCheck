function summarize(students) {
  const passed = students.filter((s) => s.score >= 60).map((s) => s.name);
  const best = students.reduce((top, s) => (top === null || s.score > top.score ? s : top), null);
  return { passed, top: best ? best.name : null };
}

module.exports = summarize;
