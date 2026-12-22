function gradeLabels(scores) {
  return scores.map((text) => {
    const n = Number(text);
    if (text.trim() === '' || Number.isNaN(n)) return 'invalid';
    if (n >= 80) return 'A';
    return n >= 60 ? 'B' : 'C';
  });
}

module.exports = gradeLabels;
