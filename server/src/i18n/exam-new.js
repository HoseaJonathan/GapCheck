// English text of the New final exam, keyed by hash of the Indonesian source (sent by examTranslations, see exams.js).
export const en = {
  // exam-new-m01-a
  gmpqv3: 'A variable\'s starting value',
  '12uwuu': 'What is the value of a variable created with let that has not been given any value?',
  k5yj23: 'An empty string',
  // exam-new-m01-b
  '139r8xb': 'Type of a comparison',
  '1d696pj': 'What data type does the expression 3 > 1 produce?',
  // exam-new-m02-a
  l4kt4q: 'Code after return',
  h96dbk: 'Inside a function, what happens to the lines below a return that has run?',
  '1n9p1gk': 'They still run as usual',
  k3evvl: 'They run after the value is returned',
  '1wdxoci': 'They do not run, because return ends the function',
  '9rr2tb': 'They throw an error when the function is called',
  // exam-new-m02-b
  '9pdtzh': 'Default parameter',
  ukrki2: 'function harga(nilai, pajak = 10) { return nilai + pajak; }\n\nWhat does harga(100, 0) return?',
  // exam-new-m03-a
  '1nrd9zn': 'Object equality',
  '18kikpd': 'const a = { id: 1 };\nconst b = a;\n\nWhat is the result of a === b, and why?',
  '15y0sht': 'false, because two objects are always considered different',
  '1tbmxx6': 'true, because both point to the same object',
  '8a6u7n': 'true, because === checks the object\'s contents one by one',
  '1wz9c2s': 'An error, because objects cannot be compared',
  // exam-new-m03-b
  '37fi64': 'Checking for an array',
  '3tuhbj': 'Which is the right way to check whether a value is an array?',
  // exam-new-m04-a
  '1jusebe': 'Changing an element\'s text',
  rpxv26: 'A page has <p class="pesan">Menunggu</p>. Which code changes its text to "Selesai"?',
  // exam-new-m04-b
  '1bv6784': 'Turning a class on and off',
  '1d0s02z': 'A button must get the class aktif when clicked, and lose it when clicked again. Which is right inside the listener?',
  // exam-new-m05-a
  j3o5g3: 'Finding one record',
  '1folj61': 'You need the one user object with a given id from an array of users. Which method fits best?',
  // exam-new-m05-b
  sripv3: 'The source array after chaining',
  '1i6mp9m': 'const angka = [1, 2, 3];\nconst hasil = angka.filter((n) => n > 0).map((n) => n + 1);\n\nWhat does angka contain after this code runs?',
  // exam-new-m06-a
  '5ppor9': 'Counting finished tasks',
  a9ry0c: 'The array tugas holds objects like { selesai: true }. Which counts the finished tasks?',
  // exam-new-m06-b
  '6eb9xl': 'Adding an item to a list',
  '13i2k35': 'You want to add one name as a new <li> to <ul id="hasil">. Which steps are correct?',
  '7gep74': 'Create the li with createElement, set its textContent, then append it to the ul',
  '19887bd': 'Set ul.textContent to the name',
  '1d4azfq': 'Call querySelector(\'li\').append(ul)',
  k0gcmj: 'Set ul.innerHTML to the name without an li element',
  // exam-new-grade-labels
  '1ph42y0': 'Turn scores into letters',
  o1rsp8: 'Write gradeLabels(scores), which takes an array of score strings and returns an array of letters in the same order.',
  '4wf92v': 'Scores of 80 and above become \'A\', scores from 60 to below 80 become \'B\', anything else \'C\'.',
  w05kfg: 'An empty string, a string of spaces only, or a string that is not a number becomes \'invalid\'.',
  // exam-new-wrong-types
  '1jwtx36': 'Check the types of form fields',
  msm5b9: 'Write wrongTypes(form), which returns the names of fields with the wrong type. The right types: name is a string, age is a number, and active is a boolean.',
  '1dkn7nh': 'Return the field names in the order name, age, active.',
  '1rfh7nl': 'A missing field counts as having the wrong type.',
  jxnzgk: 'If everything is right, return an empty array.',
  // exam-new-mark-done
  '66ox94': 'Mark the finished items',
  '1b3n63b': 'Write markDone(root, done). root holds several li elements and one element with the id info. done is an array of the texts of finished items.',
  '1e25mhl': 'Get all items with root.querySelectorAll(\'li\') and add the class done to each li whose text is in done.',
  '1woqpyd': 'Set the textContent of root.querySelector(\'#info\') to the number of items marked.',
  '1uxvr1a': 'If no item was marked, set #info to the text \'Belum ada\'.',
  // exam-new-click-counter
  xjkf97: 'Click counter with a limit',
  n8zamf: 'Write setupCounter(root, limit). root holds a button with the id add and an element with the id count that starts at 0. Each click raises the number until it reaches limit.',
  pbmz7m: 'Attach a listener with addEventListener(\'click\', ...) to root.querySelector(\'#add\').',
  '1n03sid': 'Each click raises the number in the textContent of root.querySelector(\'#count\') by one.',
  '12tyind': 'When the number reaches limit, set the button\'s disabled property to true.',
  // exam-new-top-scorer
  ux1mtb: 'Summarise participant scores',
  y47k2m: 'Write summarize(students), which takes an array of { name, score } and returns { passed, top }.',
  zwr7id: 'passed holds the names of participants with a score of 60 or above, in input order.',
  '520zwl': 'top holds the name of the participant with the highest score; on a tie, take the one that appears first.',
  '1obp2w7': 'For an empty array, return { passed: [], top: null }.',
  // exam-new-merge-by-id
  dj99h0: 'Merge two lists by id',
  '1ksgmkl': 'Write mergeById(oldList, newList), which merges two arrays of objects with ids into one array.',
  di60d6: 'If the same id is in both lists, use the object from newList.',
  cpdva1: 'Result order: the order of oldList, then the new ids in the order of newList.',
  '1b137zi': 'Do not change either input array.',
};
