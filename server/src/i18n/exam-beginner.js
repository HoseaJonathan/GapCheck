// English text of the Beginner final exam, keyed by hash of the Indonesian source (sent by examTranslations, see exams.js).
export const en = {
  // exam-beginner-m01-a
  '2d74q4': 'The value passed on by .then',
  n7ezqy: 'Promise.resolve(2)\n  .then((x) => x + 1)\n  .then((x) => { x * 2; })\n  .then((x) => console.log(x));\n\nWhat is printed?',
  // exam-beginner-m01-b
  o9csom: 'Order around await',
  '1dur4n1': 'async function f() {\n  console.log(1);\n  await null;\n  console.log(2);\n}\nf();\nconsole.log(3);\n\nIn what order is it printed?',
  // exam-beginner-m02-a
  '7lvdrt': 'The chain after .catch',
  '1ey8nc1': 'Promise.reject(new Error(\'x\'))\n  .catch(() => \'pulih\')\n  .then((v) => console.log(v));\n\nWhat happens?',
  pohv5k: '\'x\' is printed',
  '1laz1rk': '\'pulih\' is printed',
  '17o4brg': 'undefined is printed',
  wjlp1h: 'An unhandled rejection appears',
  // exam-beginner-m02-b
  '1150142': 'An error in a called function',
  e4uzp0: 'async function kirim() {\n  await simpan(); // simpan() rejects\n  console.log(\'terkirim\');\n}\n\nThe caller writes await kirim() inside try/catch. What happens?',
  '1heq4lf': '\'terkirim\' is printed, then the caller\'s catch runs',
  awpeab: '\'terkirim\' is printed and the error is lost',
  qodnsr: 'The process stops even though the caller has try/catch',
  e4hrgy: '\'terkirim\' is not printed, and the caller\'s catch receives the error',
  // exam-beginner-m03-a
  drsz7c: 'Reject without await',
  mg7jgg: 'try {\n  Promise.reject(new Error(\'a\'));\n  console.log(\'lanjut\');\n} catch (err) {\n  console.log(\'tangkap\');\n}\n\nWhat happens?',
  '1soaqpw': 'Only \'tangkap\' is printed',
  x3z2gw: '\'lanjut\' is printed, then the rejection goes unhandled',
  '1mtxh3s': 'Nothing is printed',
  '8sfjq4': '\'lanjut\' then \'tangkap\' are printed',
  // exam-beginner-m03-b
  '1vbxl5': 'Making catch work',
  '5ffnld': 'Inside the try block of an async function there is ambil().then(olah); but catch never receives its error. Which change fixes it?',
  '1eh5ncu': 'Wrap that line in setTimeout',
  '1l3bq46': 'Add a finally block after catch',
  '160640t': 'Write await in front of ambil().then(olah)',
  '9fkupa': 'Change catch (err) to catch without a parameter',
  // exam-beginner-m04-a
  '488quz': 'Result of Promise.allSettled',
  xt7vy4: 'const hasil = await Promise.allSettled([\n  Promise.reject(new Error(\'a\')),\n  Promise.resolve(1),\n]);\n\nWhat are hasil[0].status and hasil[1].value?',
  '1fzknbd': '\'rejected\' and 1',
  '1g5z1zh': '\'error\' and 1',
  nbsgj5: 'That line throws, so hasil is never filled',
  sxlf0q: '\'fulfilled\' and 1',
  // exam-beginner-m04-b
  '1xttah4': 'When Promise.all fails',
  '1hcabmd': 'Promise.all waits for a, b and c. b rejects after 50 ms, while a and c resolve after 100 ms. What happens?',
  '19l67j0': 'Resolves after 100 ms with two results',
  '1gnyi7w': 'Rejects after 100 ms with b\'s error',
  '1fplgll': 'Resolves after 50 ms with an empty array',
  kc0erd: 'Rejects after about 50 ms with b\'s error',
  // exam-beginner-m05-a
  '1a1w85w': 'A repeated query parameter',
  '1ny6j0n': 'The client sends GET /cari?tag=js&tag=node. What is req.query.tag in Express?',
  // exam-beginner-m05-b
  '1ep991l': 'A method that does not match',
  '1j0lm1w': 'An Express app only has app.delete(\'/notes/:id\', handler). The client sends GET /notes/3. What happens?',
  '1fjnas0': 'handler still runs',
  '3ubcuw': 'Express replies 404 because no GET route matches',
  j2m2et: 'Express replies 200 with an empty body',
  '4nnby': 'The server stops with an error',
  // exam-beginner-m06-a
  vgbuf3: 'A number from the query',
  '1yh05ij': 'const page = Number(req.query.page ?? \'1\');\n\nFor GET /items?page=abc, which check rejects the value?',
  // exam-beginner-m06-b
  '1oqz2w2': 'An optional parameter that gets rejected',
  sprg9y: 'const { sort } = req.query;\nif (sort !== \'asc\' && sort !== \'desc\') {\n  return res.status(400).json({ error: \'sort tidak valid\' });\n}\n\nsort is meant to be optional. What happens on GET /items without sort?',
  jshatr: 'It passes and is sorted \'asc\'',
  '1ou080z': 'The request hangs with no response',
  '66vifd': 'Express replies 404',
  '1oxizm2': 'Rejected with 400, because undefined is not asc or desc either',
  // exam-beginner-m07-a
  w6frpo: 'Success with no response body',
  '68ru0i': 'DELETE /notes/5 succeeds and the server sends no body. Which status fits best?',
  // exam-beginner-m07-b
  '1bpl6ny': 'Where next(err) goes',
  '12f2f8j': 'app.get(\'/a\', (req, res, next) => next(new Error(\'x\')));\napp.get(\'/b\', (req, res) => res.send(\'b\'));\napp.use((err, req, res, next) => res.status(500).send(err.message));\n\nWhat happens on GET /a?',
  cm4c0c: 'Route /b runs and replies \'b\'',
  irp3ua: 'The error middleware replies 500 with body \'x\'',
  '15utmb3': 'The request hangs',
  // exam-beginner-m08-a
  '13ouj2n': 'Changing an array in state',
  '7a7cp4': 'const [items, setItems] = useState([\'a\']);\n\n// inside a click handler\nitems.push(\'b\');\nsetItems(items);\n\nWhat happens on screen?',
  xt5rsq: 'No update, because the array passed in is still the same array',
  '119vool': 'It updates and shows two items',
  '1criluu': 'React throws an error at push',
  '14aqe2i': 'The old item disappears and only b shows',
  // exam-beginner-m08-b
  xz9z3z: 'Calling the setter twice',
  '1rspwil': 'count is 0. The click handler runs:\n\nsetCount(count + 1);\nsetCount(count + 1);\n\nWhat is count on the next render?',
  // exam-beginner-m09-a
  '17dw7g1': 'When an effect runs again',
  obzk1u: 'useEffect(() => { cari(kataKunci); }, [kataKunci]);\n\nWhen does this effect run?',
  '1h5dwtd': 'After every render',
  '6lunwx': 'Only once after the component appears',
  a3rr5x: 'After the first render and every time kataKunci changes',
  '1xle33q': 'Only when the component is removed',
  // exam-beginner-m09-b
  q9g6qg: 'Clearing a timer',
  q2vvya: 'useEffect(() => {\n  const id = setInterval(perbarui, 1000);\n  // ...\n}, []);\n\nWhich line should replace // ... so the timer stops when the component is removed?',
  // exam-beginner-user-orders
  knvyml: 'Get a user, then their orders',
  '13px46': 'Write getUserOrders(api, userId). api.getUser(userId) returns a Promise of the user\'s name, and api.getOrders(userId) returns a Promise of an array of orders. The function\'s result: { user, orders, error }.',
  '1bgz988': 'Call getOrders only after getUser has succeeded.',
  ej2ky9: 'If both succeed, error is null.',
  ur9ip4: 'If getOrders fails, orders becomes an empty array and error holds that error\'s message.',
  lofscl: 'If getUser fails, let the function reject with that error.',
  // exam-beginner-promisify
  '7r68rx': 'Turn a callback into a Promise',
  m3fywg: 'Write toPromise(fn). fn takes a Node-style callback as its last argument, that is callback(err, value). toPromise returns a new function that takes the other arguments and returns a Promise.',
  '1axj7t3': 'All arguments of the new function are passed to fn, followed by the callback.',
  hak7rd: 'If err is set, the Promise rejects with err.',
  '1bevqmp': 'If there is no err, the Promise resolves with value, including when value is 0.',
  // exam-beginner-create-todo
  '10afjem': 'Handler that creates a todo',
  '10ouao0': 'Write the handler createTodo(req, res) for POST /todos. The new data is in req.body, with title and done. The created todo always gets id 1.',
  '1qxmwqq': 'title must be a string that is not empty after trimming; otherwise reply 400 with { error, field: "title" }.',
  '1xw91bl': 'done may be omitted (default false); if sent and not a boolean, reply 400 with { error, field: "done" }.',
  zl5r4c: 'If valid, reply 201 with { id: 1, title, done }, with the trimmed title.',
  // exam-beginner-get-item
  '70ooa3': 'Handler that returns one item',
  xm0fov: 'Write makeGetItem(items), which returns a handler (req, res) for GET /items/:id. items is an array of { id, name } where id is a number.',
  o9j0dq: 'If req.params.id is not a positive integer, reply 400 with { error }.',
  '1tv0pm': 'If no item has that id, reply 404 with { error }.',
  '1yy7vt7': 'If it exists, reply 200 with the item.',
  // exam-beginner-request-reducer
  ejfzjm: 'A request status reducer',
  a90d5u: 'Write requestReducer(state, action) for useReducer. state has the shape { status, data, error } and starts as { status: "idle", data: null, error: null }.',
  ptwkcf: 'The action { type: \'start\' } sets status \'loading\' and error null; data stays.',
  mdjpgo: 'The action { type: \'success\', data } sets status \'success\', fills data, and error null.',
  '1yyxp2k': 'The action { type: \'failure\', error } sets status \'error\' and fills error; data stays.',
  yvdz82: 'Do not change the old state; for any other action, return the same state.',
  // exam-beginner-view-model
  '1t6g7jq': 'Display data for a search list',
  '16xtl3d': 'Write viewModel(items, query), which works out what a search list should render. items is an array of strings or not there yet. The result is { items, message }.',
  '359p4n': 'If items is null or undefined, return empty items with the message \'Memuat...\'.',
  qmrr3y: 'Match query as part of the text, ignoring upper and lower case, after trimming query.',
  '45qgga': 'If nothing matches, message is \'Tidak ada hasil\'; if something does, message is null.',
};
