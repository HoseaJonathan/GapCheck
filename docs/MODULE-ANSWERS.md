# Gap Check — Module quiz answer key

Answers and explanations for every module quiz, in English. Generated from `server/src/seed/data/modules.js` (texts translated with the same dictionaries the app uses). 89 questions in total. Pass mark: 70% of the questions in a module quiz.

## Path 1 — New: JavaScript foundations

### Module 1 — Variables, data types, and basic operators

**1. Which keyword is used for a variable that must not be reassigned?**

- a. let
- b. var
- **✔ c. const**
- d. function

Answer: **C**. A const variable cannot be reassigned, and trying to do so throws a TypeError. let and var may be reassigned, while function is used to create functions.

**2. What is the result of '7' + 2?**

- a. 9
- **✔ b. '72'**
- c. NaN
- d. An error, because the types differ

Answer: **B**. If one operand of + is a string, JavaScript concatenates text instead of adding. The number 2 is converted to a string, so the result is '72'.

**3. Which one is not a primitive data type in JavaScript?**

- a. string
- b. boolean
- **✔ c. array**
- d. undefined

Answer: **C**. The seven primitive types are string, number, boolean, undefined, null, bigint, and symbol. An array is an object.

**4. What is the result of 7 % 2?**

- **✔ a. 1**
- b. 3.5
- c. 0
- d. 14

Answer: **A**. The % operator gives the remainder. 7 divided by 2 is 3 with a remainder of 1. 3.5 is the result of 7 / 2, and 14 is the result of 7 * 2.

### Module 2 — Functions: parameters, return, and arrow functions

**1. What value does a function that finishes without reaching return give back?**

- a. null
- b. 0
- **✔ c. undefined**
- d. An empty string ''

Answer: **C**. A function without return still returns a value, which is undefined. That is why const hasil = sapa("Ayu") holds undefined.

**2. With const tambah = (a, b) => a + b;, what is the result of tambah(2, 3)?**

- **✔ a. 5**
- b. '23'
- c. undefined

Answer: **A**. The body of this arrow function is a single expression without curly braces, so a + b is returned automatically. Both arguments are numbers, so the result is 5.

**3. With const kali = (a, b) => { a * b };, what is the result of kali(2, 3)?**

- a. 6
- **✔ b. undefined**
- c. A syntax error
- d. NaN

Answer: **B**. The curly braces create a block, and that block has no return. The multiplication is computed but not returned, so the result is undefined.

**4. In function sapa(nama) { ... } called with sapa('Ayu'), what is 'Ayu' called?**

- a. Parameter
- b. The return value
- c. The function name
- **✔ d. Argumen**

Answer: **D**. The value sent when calling a function is called an argument. nama is the parameter, which is the name that receives that argument inside the function.

### Module 3 — == vs === comparison and data types

**1. What is the result of '5' === 5?**

- a. true
- **✔ b. false**
- c. An error, because the types differ

Answer: **B**. === does not convert types. The string '5' and the number 5 have different types, so the result is false. With ==, the result is true because the string is converted to a number first.

**2. What is the result of typeof null?**

- a. 'null'
- b. 'undefined'
- **✔ c. 'object'**
- d. 'number'

Answer: **C**. typeof null gives 'object'. This is a mistake from the early versions of JavaScript that was kept for compatibility. To check for null, use x === null.

**3. What is the result of [1, 2] === [1, 2]?**

- **✔ a. false, because they are two different arrays and what is compared is their references**
- b. true, because the contents are the same
- c. An error, because arrays cannot be compared

Answer: **A**. An array is an object, and objects are compared by reference. Two array literals create two separate objects, so the result is false even though the contents are the same.

**4. const age = input.value; holds the text "17" from an input. Which check is correct for "age equals 17"?**

- a. age === 17
- b. age = 17
- c. age == '17' && typeof age === 'number'
- **✔ d. Number(age) === 17**

Answer: **D**. input.value is always a string, so age === 17 is false. age = 17 is an assignment, not a comparison. typeof age is 'string', so the third option is always false. Number(age) converts it to 17 first.

### Module 4 — Selecting elements and handling events in the DOM

**1. A page contains three <li class="item"> elements. What does document.querySelector('.item') return?**

- a. A NodeList with three elements
- **✔ b. The first matching <li> element**
- c. An array with three elements
- d. null

Answer: **B**. querySelector always returns a single element, the first match in document order. To get all of them, use querySelectorAll.

**2. Which is the correct way to run the save function every time the btn button is clicked?**

- a. btn.addEventListener('click', save())
- b. btn.addEventListener(save, 'click')
- c. btn.addEventListener('click', 'save')
- **✔ d. btn.addEventListener('click', save)**

Answer: **D**. The first argument is the event name and the second is the function. save() calls the function at registration time, and 'save' is just a string, not a function.

**3. What does document.querySelector('#tidak-ada') return if no element matches?**

- a. undefined
- b. An empty NodeList
- **✔ c. null**
- d. Throws an error

Answer: **C**. querySelector returns null if nothing matches. querySelectorAll, by contrast, returns an empty NodeList. That is why the result of querySelector needs to be checked before use.

**4. Submitting a form reloads the page. Inside a submit listener attached with addEventListener, what prevents it?**

- **✔ a. event.preventDefault()**
- b. event.stopPropagation()
- c. Returning false from the listener

Answer: **A**. preventDefault cancels the browser's default action, which is submitting the form and reloading the page. stopPropagation only stops the event from bubbling up to parent elements. return false has no effect on listeners attached with addEventListener.

### Module 5 — Array methods: map, filter, and find

**1. What is the result of [1, 2, 3].map((n) => n * 2)?**

- a. [1, 2, 3]
- b. 12
- **✔ c. [2, 4, 6]**
- d. 6

Answer: **C**. map calls the callback for each element and assembles the results into a new array of the same length: 1 × 2, 2 × 2, and 3 × 2.

**2. What is the result of [5, 8, 12].find((n) => n > 20)?**

- a. []
- **✔ b. undefined**
- c. null
- d. -1

Answer: **B**. find returns the first matching element. No number is above 20, so the result is undefined. An empty array [] is what filter gives for the same case.

**3. What is the result of [3, 7, 10].filter((n) => n > 5)?**

- **✔ a. [7, 10]**
- b. 7
- c. [false, true, true]

Answer: **A**. filter keeps the elements whose callback is true and always returns an array. [false, true, true] is the result of map with the same callback.

**4. Why does ['a', 'b'].map((s) => { s.toUpperCase(); }) give [undefined, undefined]?**

- a. map cannot be used on an array of strings
- b. toUpperCase changes the original array so map loses its data
- c. map only processes the first element
- **✔ d. The callback uses curly braces without return, so every call returns undefined**

Answer: **D**. The value the callback returns becomes the element of the new array. With curly braces, return must be written yourself. Write (s) => s.toUpperCase() or add return.

### Module 6 — reduce and showing array results in the DOM

**1. What is the result of [2, 4, 6].reduce((sum, n) => sum + n, 10)?**

- a. 12
- **✔ b. 22**
- c. 10
- d. [12, 22]

Answer: **B**. The accumulator starts at the initial value 10, then 2, 4, and 6 are added. The result is 22. The number 12 is the result if the initial value is 0.

**2. What happens with [].reduce((sum, n) => sum + n)?**

- a. Gives 0
- b. Gives undefined
- **✔ c. Throws a TypeError, because the array is empty and there is no initial value**
- d. Gives []

Answer: **C**. Without an initial value, reduce uses the first element as the accumulator. An empty array has no first element, so reduce throws a TypeError. With an initial value of 0, the result is 0.

**3. You want to show the name a user typed inside an <li>. Which fits best?**

- a. li.innerHTML = nama
- **✔ b. li.textContent = nama**
- c. li.setAttribute('nama', nama)

Answer: **B**. textContent inserts the name as plain text. innerHTML parses its contents as HTML, so input such as <img onerror=...> could run. setAttribute only creates an attribute and does not show any text.

**4. The array nilai holds [70, 85, 90]. Which one computes the average?**

- a. nilai.map((n) => n / 3)
- b. nilai.filter((n) => n > 0).length
- c. nilai.find((n) => n)
- **✔ d. nilai.reduce((s, n) => s + n, 0) / nilai.length**

Answer: **D**. reduce adds all the values up to 245, then divides by the number of values, 3. map produces an array, filter(...).length counts elements, and find only returns the first element.

## Path 2 — Beginner: REST API and React

### Module 1 — Callbacks, Promises, and async/await

**1. The following function is called as f():

async function f() {
  return 5;
}

What value does f() return?**

- a. The number 5
- **✔ b. A Promise that resolves with the value 5**
- c. undefined
- d. A new function that must be called again

Answer: **B**. An async function always returns a Promise. The returned value becomes that Promise's resolved value, so the number 5 is only obtained through await f() or f().then(...).

**2. What is the output order of the following code?

console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');**

- a. A B C D
- b. A D B C
- **✔ c. A D C B**
- d. A C D B

Answer: **C**. Synchronous code (A, then D) finishes first. The Promise callback goes into the microtask queue, which is emptied before timer callbacks, so C is printed before B even though the setTimeout delay is 0 ms.

**3. What happens to the following Promise?

const p = new Promise((resolve, reject) => {
  resolve('ok');
  reject(new Error('gagal'));
});**

- a. p becomes rejected because reject was called last
- b. p throws a TypeError because resolve and reject are called together
- c. p stays pending because resolve and reject cancel each other out
- **✔ d. p is fulfilled with the value 'ok', and the reject call is ignored**

Answer: **D**. A Promise's state can only change once. After the first resolve, the Promise is already fulfilled, so the later reject call has no effect and throws no error.

**4. In a Node.js callback shaped like (err, data) => { ... }, when does err hold a value other than null?**

- **✔ a. When the operation failed; data usually cannot be used**
- b. When the operation succeeded but the data is empty
- c. When the callback is called more than once

Answer: **A**. In the error-first convention, the first argument is only filled when the operation fails. That is why the callback checks err first before using data.

### Module 2 — Error handling in asynchronous code

**1. Look at the following code:

async function f() {
  throw new Error('x');
}
const p = f();

What happens on the line const p = f();?**

- a. The error is thrown on that line and stops the code after it
- **✔ b. p holds a Promise that is rejected with Error 'x'**
- c. p holds undefined
- d. p holds an Error object

Answer: **B**. Inside an async function, throw does not come out as a synchronous exception. The error becomes the rejection reason of the returned Promise, and only shows up when the Promise is awaited or given a .catch.

**2. Why is asyncHandler written as (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)?**

- a. So the handler runs faster
- b. So the response is sent twice when an error occurs
- c. So synchronous errors inside fn are ignored
- **✔ d. So a rejection from fn is forwarded to next, because the caller of the handler does not handle the Promise it returns**

Answer: **D**. A caller such as Express 4 does not attach .catch to the Promise from the handler. With .catch(next), the rejection reason is handed to next so it reaches the error middleware.

**3. When does the finally block in try/catch/finally run?**

- a. Only when the try block succeeds with no error
- b. Only when the catch block runs
- **✔ c. Always, after try finishes (and after catch if an error occurred)**

Answer: **C**. finally runs on both paths, success and failure. That makes finally a good fit for cleanup work such as turning off a loading indicator.

**4. fetchData() resolves with the value null. What is printed?

fetchData()
  .then((data) => {
    if (!data) throw new Error('kosong');
    return data;
  })
  .catch((err) => console.log(err.message));**

- **✔ a. kosong**
- b. Nothing, because the throw inside .then is lost
- c. null

Answer: **A**. A throw inside a .then callback makes the Promise returned by that .then reject. The .catch at the end of the chain receives that error and prints its message, which is "kosong".

### Module 3 — Why try/catch does not catch Promise errors

**1. When can a synchronous try/catch catch an error from a Promise?**

- a. Always, as long as the function that returns the Promise is called inside the try block
- **✔ b. Only if the Promise is awaited inside the try block**
- c. Only in Node, not in the browser

Answer: **B**. try/catch only guards code while the try block is still running. With await, execution waits inside try until the Promise settles, so its rejection is thrown there and caught by catch.

**2. task() rejects with Error 'gagal'. What is the result of await load()?

async function load() {
  try {
    return task();
  } catch (err) {
    return 'cadangan';
  }
}**

- a. 'cadangan', because task() is called inside the try block so its rejection is caught by catch
- b. undefined
- **✔ c. Error 'gagal' is thrown to the caller, because catch never runs**
- d. A Promise that never settles

Answer: **C**. Without await, return task() hands that Promise straight out as the function's result and the try block finishes. The rejection happens afterwards, outside try, so await load() throws Error 'gagal'. With return await task(), the result becomes 'cadangan'.

**3. What happens in the following code?

try {
  setTimeout(() => {
    throw new Error('x');
  }, 0);
} catch (err) {
  console.log('tertangkap');
}**

- **✔ a. this catch does not catch that error, because the setTimeout callback runs after the try block has finished**
- b. 'tertangkap' is printed, because the setTimeout callback is written inside the try block so the error it throws is still caught by catch
- c. setTimeout rejects a callback that throws an error

Answer: **A**. The try block only registers the timer and then finishes. By the time the callback runs, that try/catch is no longer active, so the error becomes an uncaught exception.

**4. Inside a retry loop, the delay is made with await sleep(ms), where sleep wraps setTimeout in a Promise. Why is writing just setTimeout(() => {}, ms) not enough?**

- a. setTimeout does not accept a delay longer than 1000 ms
- b. setTimeout is only available in the browser
- c. setTimeout throws an error when called inside an async function
- **✔ d. setTimeout does not pause execution: the loop moves straight on to the next attempt without waiting**

Answer: **D**. setTimeout only schedules a callback and returns immediately. An async function only really waits when a Promise is awaited, and that Promise resolves when the timer finishes.

### Module 4 — Running Promises in parallel (Promise.all, Promise.allSettled)

**1. Given const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

What is the result of await Promise.all([wait(300, 'a'), wait(100, 'b')])?**

- a. ['b', 'a']
- **✔ b. ['a', 'b']**
- c. 'b'
- d. An error, because the two Promises settle at different times

Answer: **B**. Promise.all arranges results in the order of the input array, not the order they finish. Even though 'b' finishes first, the result is still ['a', 'b'].

**2. What is the problem with the following code?

const stocks = ids.map(async (id) => await stockOf(id));
const total = stocks.reduce((sum, n) => sum + n, 0);**

- **✔ a. stocks holds Promises, not numbers, so total is not the sum of the stock; the results must be awaited first with await Promise.all(stocks)**
- b. map must not receive an async function, so this code is a syntax error
- c. The requests run sequentially, so the result is correct but slow

Answer: **A**. An async function always returns a Promise, so map produces an array of Promises. Adding numbers to a Promise produces a string such as "0[object Promise]...". Promise.all turns it into an array of numbers.

**3. A page loads three pieces of data from three services. If one service fails, the other two must still show. Which is the best fit?**

- a. Promise.all, because all the data loads in parallel
- b. Promise.race, because it takes the fastest result
- c. await one by one inside a loop without try/catch
- **✔ d. Promise.allSettled, then show the elements with fulfilled status**

Answer: **D**. Promise.allSettled waits for all Promises and reports each one's status without rejecting. Promise.all fails completely as soon as one rejects, and Promise.race gives only one result.

**4. Three Promises started at the same time settle in 100 ms, 200 ms, and 300 ms. About how long does await Promise.all([...]) wait?**

- a. 600 ms
- b. 100 ms
- **✔ c. 300 ms**
- d. 200 ms

Answer: **C**. Because all three run at the same time, Promise.all finishes when the slowest Promise finishes, which is about 300 ms. The figure of 600 ms is the time if the three were awaited one after another.

### Module 5 — Routing and parameters in Express (req.params, req.query)

**1. The route app.get('/products/:id', handler) receives GET /products/7?color=red. What does req.params hold?**

- a. { id: 7 }
- b. { id: '7', color: 'red' }
- c. { id: '7?color=red' }
- **✔ d. { id: '7' }**

Answer: **D**. The query string is split off before the route is matched, so params only holds the path part. Its value is the string '7', not a number.

**2. For the same request, GET /products/7?color=red, what is the value of req.query.color?**

- **✔ a. 'red'**
- b. undefined, because color is not declared in the route
- c. ['red']

Answer: **A**. The query string does not need to be declared in the route. Express parses it into req.query, and a single value becomes a plain string.

**3. Why is the condition if (req.params.id === 42) never true?**

- a. req.params is only filled once express.json() is installed
- b. The === operator cannot compare numbers
- **✔ c. req.params.id is always a string, while 42 is a number, and === does not convert types**

Answer: **C**. Route parameters are always strings. '42' === 42 is false because the types differ. Convert first with Number(req.params.id) before comparing.

**4. app.get('/users/:id', ...) is registered before app.get('/users/me', ...). Where is GET /users/me routed?**

- a. To the /users/me handler, because it is an exact match
- **✔ b. To the /users/:id handler with id equal to 'me'**
- c. 404, because the two routes clash
- d. To both handlers in turn

Answer: **B**. Express checks routes in registration order and uses the first one that matches. /users/:id matches 'me', so the /users/me route is never reached. Register the more specific route first.

### Module 6 — Validating query parameters

**1. The client sends GET /books?level= (with no value). What is the value of req.query.level?**

- a. undefined, because a parameter without a value is treated as not sent
- **✔ b. '' (an empty string)**
- c. null
- d. false

Answer: **B**. A parameter that is present but has no value becomes an empty string. That is why checking level === undefined is not enough; the empty string must be rejected by the allowed-values check.

**2. What happens for an invalid level value in the following handler?

if (!LEVELS.includes(level)) res.status(400).json({ error: 'level tidak valid' });
res.json(books.filter((b) => b.level === level));**

- a. Express stops the handler automatically after the 400 status
- b. Both responses are sent to the client in sequence: first the 400 status with the error message, then the filtered book list with status 200
- **✔ c. The 400 response is sent, then the second res.json still runs and Express throws an error because the headers were already sent**

Answer: **C**. res.status(...).json(...) only sends a response; the handler function carries on. Without return, the second res.json tries to send a response again and triggers "Cannot set headers after they are sent".

**3. Which one leaves the request hanging (the client waits until timeout) when the level value is invalid?**

- **✔ a. if (!valid) return;**
- b. if (!valid) return res.status(400).json({ error: 'level tidak valid' });
- c. if (!valid) return res.sendStatus(400);

Answer: **A**. return without sending a response ends the handler, but the client never receives a reply. The other two options send status 400 before leaving the handler.

**4. Why is checking LEVELS.includes(level) safer than level !== 'expert'?**

- a. includes is faster than the !== operator
- b. includes lowercases the value before comparing, so spelling variations such as Basic or BASIC are automatically accepted as basic without a separate check
- c. Express requires using includes for query parameters
- **✔ d. Every value outside the list is rejected automatically, including empty strings, typos, and arrays; a blacklist only rejects the values someone already thought of**

Answer: **D**. A whitelist accepts only values known to be right. With a blacklist, values such as '', 'Basic', or an array get through because they are not equal to 'expert'.

### Module 7 — Status codes and error middleware

**1. The client sends POST /users without the required email field. Which status fits best?**

- a. 200 OK
- **✔ b. 400 Bad Request**
- c. 404 Not Found
- d. 500 Internal Server Error

Answer: **B**. The fault is in the client's input, so the group is 4xx, and 400 signals an invalid request. 404 is for a resource that does not exist, while 500 is for a server fault.

**2. How does Express recognize a function as error middleware?**

- a. The function is registered with app.error()
- b. The function is named errorHandler
- c. The function is installed before all routes
- **✔ d. The function has four parameters: (err, req, res, next)**

Answer: **D**. Express tells error middleware apart by its parameter count. A function with four parameters is only called when an error has been passed on, and is usually installed after all routes.

**3. In Express 4, the route app.get('/x', async () => { throw new Error('boom'); }) is installed without a wrapper. What happens on GET /x?**

- a. The error middleware responds 500 with the message boom
- b. Express retries the handler until it succeeds
- **✔ c. The error middleware is not called; the rejected Promise is not handled, so the client gets no response**

Answer: **C**. Express 4 ignores the Promise a handler returns, so its rejection never reaches next. As a result the client gets no reply, and since Node.js 15 that unhandled rejection stops the server process. The asyncHandler wrapper fixes it with .catch(next).

**4. With the error middleware res.status(err.status ?? 500).json({ error: err.message || 'Internal Server Error' }), what is the response for throw new Error('x')?**

- **✔ a. 500 with { error: 'x' }**
- b. 200 with { error: 'x' }
- c. 500 with { error: 'Internal Server Error' }
- d. 400 with { error: 'x' }

Answer: **A**. A plain Error has no status property, so err.status ?? 500 gives 500. The message 'x' is not empty, so the fallback text 'Internal Server Error' is not used.

**5. A user is logged in with a valid token but tries to delete a record that belongs to another user. Which status fits?**

- a. 401 Unauthorized
- **✔ b. 403 Forbidden**
- c. 404 Not Found
- d. 500 Internal Server Error

Answer: **B**. The user's identity is known, so the problem is not authentication (401). They simply are not allowed to do that action, and that is what 403 Forbidden means.

### Module 8 — State and conditional rendering

**1. What does {count && <p>Ada {count}</p>} render when count is 0?**

- a. Nothing at all
- **✔ b. The text "0"**
- c. <p>Ada 0</p>
- d. An error, because a number cannot be rendered

Answer: **B**. 0 && ... returns 0, and React renders the number 0 as text. Only true, false, null, and undefined are not rendered.

**2. What does {isLoggedIn && <Menu />} render when isLoggedIn is false?**

- **✔ a. Nothing at all**
- b. The text "false"
- c. An error, because a boolean cannot be rendered
- d. <Menu />

Answer: **A**. false && ... produces false, and React does not render booleans. Unlike the number 0, false produces no text at all.

**3. A component calls setCount(5) inside a click handler. Which statement is true?**

- a. count is 5 immediately on the next line of the same handler
- b. The page reloads with count equal to 5
- **✔ c. React schedules a re-render; in the next render count is 5**

Answer: **C**. The setter does not change the count variable of the render currently running. It schedules a re-render, and in that render useState returns the new value.

**4. You want to show <Spinner /> when loading is true and <List /> when it is false. Which is correct?**

- a. {loading && <Spinner />}
- b. {if (loading) { <Spinner /> } else { <List /> }}
- c. {<Spinner /> ? loading : <List />}
- **✔ d. {loading ? <Spinner /> : <List />}**

Answer: **D**. For two branches a ternary is used. && has only one branch, so List never shows. if cannot be written inside JSX curly braces. The third option tests <Spinner />, which is always truthy, so what gets rendered is the value of loading.

### Module 9 — Fetching data with useEffect (loading, error, cleanup)

**1. What is the problem with the following effect?

useEffect(() => {
  fetch('/api/items').then((r) => r.json()).then(setItems);
});**

- a. The effect never runs because it has no dependency array
- b. The effect only runs once after the first render, because without a dependency array React treats it the same as [], so the data is never updated
- **✔ c. The effect runs after every render; setItems triggers a render, then the effect fetches again endlessly**

Answer: **C**. Without a dependency array, the effect runs after every render. setItems with a new array triggers a render, the render triggers the effect, and the cycle repeats. To load once, write [] as the dependency.

**2. The server responds 404 to a fetch. What does the Promise from fetch do?**

- a. Rejects with a 404 error, so the failure goes straight to .catch without needing to check res.ok or res.status
- **✔ b. Resolves with a Response object whose res.ok is false**
- c. Throws an error synchronously
- d. Never settles

Answer: **B**. fetch only rejects when the request itself fails, for example because of the network or being cancelled. Any HTTP status, including 404 and 500, still resolves, so the code must check res.ok or res.status itself.

**3. When does the cleanup function returned by an effect run?**

- a. Only once, when the component first appears
- b. Every time the fetch inside the effect finishes, so cleanup is the place to save the fetch result to state before the component re-renders
- c. Never, unless called manually
- **✔ d. Before the effect runs again because a dependency changed, and when the component is removed from the screen**

Answer: **D**. React runs the old effect's cleanup before running the new effect, and once more when the component unmounts. That makes cleanup a good place to cancel an old request.

**4. Why is useEffect(async () => { ... }, []) discouraged?**

- **✔ a. An async function returns a Promise, while React expects an effect to return a cleanup function or nothing**
- b. Async functions are not supported by modern browsers
- c. fetch cannot be used inside useEffect

Answer: **A**. An effect's return value is treated as a cleanup function. A Promise is not a function, so React cannot use it for cleanup. The correct pattern is to define an async function inside the effect and then call it.

## Path 3 — Intermediate: MERN application architecture

### Module 1 — Retry with exponential backoff

**1. withRetry is called with attempts 4 and baseDelayMs 200, and task always fails. Which delays are waited before withRetry finally rejects?**

- **✔ a. 200, 400, 800 ms**
- b. 200, 400, 800, 1600 ms
- c. 200, 200, 200 ms
- d. 0, 200, 400, 800 ms

Answer: **A**. There are four attempts, so there are three delays between them: 200 × 2^0, 200 × 2^1, and 200 × 2^2. After the fourth attempt, the error is thrown immediately without waiting.

**2. Which response is the least worth retrying?**

- a. 503 Service Unavailable
- b. Network timeout
- **✔ c. 404 Not Found**
- d. 429 Too Many Requests

Answer: **C**. 404 means the resource really does not exist, so repeating the request does not change the result. The other three are temporary failures that may succeed if tried again.

**3. Inside the retry loop is written try { return task(n); } catch (err) { ... }, without await. What is the consequence if task rejects?**

- a. Retry still works normally
- **✔ b. The rejection escapes catch, so withRetry rejects on the first attempt without repeating**
- c. task is called twice on every attempt
- d. The code is a syntax error because return must be outside try

Answer: **B**. Without await, the Promise from task is returned immediately and the try block finishes. The rejection happens outside try, so catch, which holds the retry logic, never runs.

**4. What is the purpose of adding jitter to the backoff delay?**

- a. To make the total waiting time always shorter
- b. To guarantee the next attempt will succeed
- c. To remove the need for a limit on the number of attempts
- **✔ d. So that many clients that failed together do not retry at exactly the same moment**

Answer: **D**. Without jitter, clients that failed at the same time will also retry at the same time, flooding the server again. A random value spreads those retries over a wider range of time.

### Module 2 — Timeouts and cancellation (Promise.race, AbortController)

**1. Given const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

What is the result of await Promise.race([wait(300, 'a'), wait(100, 'b')])?**

- a. 'a', because Promise.race favors the order inside the array
- **✔ b. 'b', the result of the Promise that settles first**
- c. ['b', 'a'], because results are arranged by time of completion
- d. An error, because the two Promises settle at different times

Answer: **B**. Promise.race follows the Promise that settles first, not the array order. 'b' settles after 100 ms, so the result is 'b'. An array of results is the behavior of Promise.all.

**2. withTimeout(slow, 100) rejects after 100 ms, although slow needs 300 ms. What happens to the slow operation?**

- a. It is cancelled automatically by Promise.race as soon as the timer wins
- b. It also rejects with the same timeout error
- c. It is stopped by clearTimeout inside finally
- **✔ d. It keeps running until it finishes; its result is just ignored**

Answer: **D**. Promise.race only picks which result is used and cannot stop other Promises. clearTimeout in finally removes the timeout timer, not the slow operation. To stop it, that operation must accept an AbortSignal.

**3. fetch(url, { signal: AbortSignal.timeout(2000) }) is sent, and the server does not answer within 2 seconds. What is the value of err.name in .catch?**

- **✔ a. 'TimeoutError'**
- b. 'AbortError'
- c. 'TypeError'
- d. 'NetworkError'

Answer: **A**. The signal from AbortSignal.timeout aborts with a reason named TimeoutError, and fetch rejects with that reason. AbortError is the name for manual cancellation through controller.abort().

**4. A component is removed from the screen while a fetch is still running, and cleanup calls controller.abort(). How should .catch treat this AbortError?**

- a. Show the message 'Gagal memuat data', because the request did not finish properly
- b. Repeat the request with exponential backoff until it succeeds, because the failure is temporary
- **✔ c. Ignore it, because the cancellation was deliberate and the result is not needed anyway**

Answer: **C**. The AbortError here appears because your own code cancelled it. Showing an error message or repeating the request would just do work for a component that no longer exists.

### Module 3 — Diagnosing asynchronous bugs: a missing await and race conditions

**1. What is the problem with the following code?

async function saveAll(items) {
  items.forEach(async (item) => {
    await save(item);
  });
  console.log('semua tersimpan');
}**

- a. forEach does not accept an async function, so this code is a SyntaxError
- b. save runs one at a time so it is slow, but the message prints right after the last item has been saved
- **✔ c. The message prints before save finishes, and a rejection from save is handled by no one**
- d. Only the last item is saved because the callbacks overwrite each other

Answer: **C**. forEach discards the Promise from the async callback, so saveAll waits for nothing and prints the message right away. If save rejects, that discarded Promise becomes an unhandled rejection. The code is not a syntax error, and all items are still sent to save.

**2. Which fix guarantees the message prints after all saves finish, while save still runs in parallel?**

- **✔ a. await Promise.all(items.map((item) => save(item)))**
- b. await items.forEach(async (item) => save(item))
- c. items.map(async (item) => save(item)), without Promise.all
- d. Adding await sleep(1000) before console.log('semua tersimpan')

Answer: **A**. map collects the Promise from each save, and Promise.all waits for them all. forEach returns undefined, so the await in front of it waits for nothing. map without Promise.all only produces an array of Promises. A delay still does not guarantee that save has finished.

**3. In the deposit example, why is the final balance 130, not 180?**

- a. The second write failed, so the deposit of 50 was cancelled
- b. Promise.all ran deposit(30) twice
- c. await read() did not wait, so the balance read was undefined
- **✔ d. Both calls read 100 before either wrote, then the last write (100 + 30) overwrote 150**

Answer: **D**. Both deposits read the balance while it was still 100. deposit(50) wrote 150, then deposit(30) wrote 130 based on the same old value. No operation failed; one update was simply overwritten.

**4. An Express handler reads a user, then runs await User.updateOne({ _id }, { $set: { points: user.points + 10 } }). Two requests for the same user arrive at the same time. Which fix fits best?**

- a. Adding one more await in front of User.updateOne
- **✔ b. Using an atomic update { $inc: { points: 10 } }, so the database adds the value**
- c. Wrapping the whole handler in try/catch
- d. Sending the response before updateOne, so the second request does not get to read the same points value from the database

Answer: **B**. This is the same read, modify, write pattern as the deposit example. $inc makes MongoDB add the value to the document atomically, so no old value overwrites it. An extra await and try/catch do not change the order of reads and writes.

### Module 4 — Structuring Express middleware

**1. The middleware (req, res, next) => { console.log(req.url); } is installed with app.use before all routes. What happens on every request?**

- a. Express calls next automatically after the function finishes
- **✔ b. The request hangs: no response until the client times out**
- c. Express responds 500 because next was not called

Answer: **B**. Express does not continue the chain by itself. This middleware sends no response and does not call next, so the request stops there with no reply.

**2. In Express 5, app.use(express.json()) is installed after app.post('/notes', handler). The client sends JSON to POST /notes. What does req.body hold in the handler?**

- **✔ a. undefined**
- b. The parsed JSON object
- c. The raw JSON string
- d. An empty object {}

Answer: **A**. Middleware only applies to requests that pass through it before the route. The /notes handler already sent its response before express.json() got to run, so req.body has not been filled. Express 5 leaves it undefined; Express 4 filled it with {}.

**3. Where should error middleware be installed?**

- a. Earliest, before express.json()
- b. Inside every route handler
- c. Inside app.listen
- **✔ d. After all routes and ordinary middleware**

Answer: **D**. Express forwards an error to the error middleware registered after the point where the error occurred. By installing it last, errors from all earlier routes and middleware are caught.

**4. With admin.use(requireApiKey) and app.use('/admin', admin), does requireApiKey run for GET /public?**

- a. Yes, because all middleware runs for all requests
- b. Yes, but only if the x-api-key header is sent
- **✔ c. No, because router middleware only applies to requests that enter that router, which is paths under /admin**

Answer: **C**. The router is mounted at the path '/admin', so the middleware inside it only runs for requests whose path starts with /admin. /public is handled in app without passing through the admin router.

### Module 5 — Separating layers: router, controller, and service

**1. In which layer does the line if (product.stock < qty) throw ... best belong?**

- a. The router, because the router is the first layer to receive the request and can reject the order straight away
- b. The error middleware, because this condition ends in an error
- c. A React component, so the user sees the message immediately
- **✔ d. The service, because this is a business rule that must hold wherever the order is created from**

Answer: **D**. Having enough stock is a business rule, not an HTTP matter. In the service, that rule applies to controllers, scripts, and tests alike. The router only maps paths, the error middleware only shapes responses, and a check on the client can be bypassed.

**2. Why should a service not take req and res?**

- a. Express forbids passing the req object to functions outside the handler, so a service cannot read it
- **✔ b. So the service can be called and tested without an HTTP server, for example from a test or a seed script**
- c. So Express processes each request faster
- d. Because req and res are only available in Express 4

Answer: **B**. A service that only takes plain data can be called from anywhere, including a test that calls its function directly with a fake database. Express does not forbid passing req, and this separation does not make requests faster.

**3. Which is a sign of a leaking layer?**

- **✔ a. The service calls res.status(404).json(...) when a product is not found**
- b. The controller calls the service, then picks status 201 and sends the result as JSON
- c. The router registers router.post('/', controller.create)
- d. The error middleware reads err.status to choose the status code

Answer: **A**. A service that calls res is tied to HTTP and cannot be used without a request. The other three are the normal responsibilities of their layers.

**4. In Express 5, an async controller.create is installed without asyncHandler, and then the service throws HttpError(409). What happens?**

- a. The request hangs because the rejection from the controller is not handled
- b. Express responds 500 because the status property on the error is ignored
- **✔ c. The rejection is forwarded to the error middleware, which responds 409 from err.status**
- d. The server process stops because of an unhandled rejection

Answer: **C**. Express 5 forwards rejections from async handlers to next automatically, so the error middleware receives the HttpError and reads status 409. A hanging request and an unhandled rejection are Express 4 behavior without a wrapper.

### Module 6 — Custom hooks for server data

**1. Components A and B both call useFetch('/api/items'). Which statement is true?**

- **✔ a. Each has its own data, loading, and error state, and each sends its own request**
- b. They share one state because they call the same hook, so the request is sent only once and the result is shared
- c. Component B waits until A's request finishes
- d. React throws an error because the same hook is used in two components

Answer: **A**. A custom hook shares logic, not state. Every call runs its own useState and useEffect, so A and B each send a request. Sharing results needs a cache, for example from a data fetching library.

**2. Which one breaks the rules of hooks?**

- a. Calling useFetch on the first line of the component body
- b. Calling useState and useEffect inside useFetch
- **✔ c. if (show) { const result = useFetch(url); }**
- d. Naming the hook useFetch

Answer: **C**. Hooks must be called at the top level of a component or custom hook, in the same order on every render. Inside an if, a hook is only called on some renders. Calling other hooks inside a custom hook is precisely what makes it a hook.

**3. useFetch(url, { headers: { a: 1 } }) puts that options object in the dependency array [url, options]. What is the consequence?**

- a. The effect only runs once, because the contents of the options object never change
- **✔ b. A new object is created on every render, so the effect and fetch run again after every render**
- c. React compares the object's contents one by one, then skips the effect

Answer: **B**. React compares dependencies with Object.is, which is by reference. An object literal on every render is a new object, so the dependency counts as changed, the effect runs, setState triggers a render, and the cycle repeats.

**4. Why does useFetch ignore errors named AbortError?**

- a. AbortError never happens with fetch
- b. AbortError means the server responded with status 500, and such failures are already handled by the error middleware in Express
- c. So loading stays true until the page is reloaded
- **✔ d. The abort happens because of cleanup, which is when url changes or the component is removed, so the result is not needed anyway**

Answer: **D**. Cleanup calls controller.abort(), and fetch rejects with AbortError. By then the new effect is already running or the component is gone, so saving the error to state would only show a mistaken failure message. An HTTP status such as 500 is never an AbortError.

### Module 7 — Tracing a request from React to Express (proxy, CORS, cookies)

**1. A React page at http://localhost:5173 calls fetch('http://localhost:4000/questions'). Why is this a cross-origin request?**

- a. Because the path /questions differs from the path of the page currently open
- **✔ b. Because the port differs, and an origin consists of scheme, host, and port**
- c. Because the browser always treats localhost as a different origin
- d. Because a GET request to another server always needs CORS

Answer: **B**. Two URLs share an origin only if scheme, host, and port are the same. The host is localhost in both, but ports 5173 and 4000 differ. The path is not part of the origin.

**2. Login succeeds and the server sets a cookie. Express uses cors({ origin: 'http://localhost:5173', credentials: true }), but fetch('http://localhost:4000/auth/me') from React always gets 401. What is the most likely cause?**

- a. The server must use origin: '*', because an exactly named origin rejects requests that carry cookies
- b. Cookies are only sent with the POST method
- c. Status 401 means the browser rejected the request because of CORS
- **✔ d. fetch was called without credentials: 'include', so the browser does not send cookies**

Answer: **D**. For cross-origin requests, fetch does not send cookies unless given credentials: 'include'. The server is right; origin '*' must not be used with credentials. 401 is the server's answer, not the browser's CORS rejection.

**3. The Network tab shows GET /api/products with status 200 and body { "items": [ ... ] }, but the list on screen is empty with no error. What do you check first?**

- a. The CORS configuration in Express, because the browser may block the response before the component gets to read it
- b. The Vite proxy, because the request may not reach the server
- **✔ c. The component code that reads the response, for example reading data.products when the array is in data.items**
- d. The database query in the service, because the result may be empty

Answer: **C**. Status 200 with a body containing items proves the proxy, server, and database are working, and a visible response means it was not blocked. The fault happens after the response arrives, which is in how the component reads the data.

**4. During development everything works. After the build is deployed as static files, every request to /api is answered with 404. What is the most likely cause?**

- **✔ a. The proxy in vite.config.js only runs on the Vite server, not on the static hosting of the build**
- b. The build process removes all fetch calls from the code
- c. Express 5 cannot run in production mode
- d. The browser blocks paths starting with /api on the production page, unless the server sends CORS headers

Answer: **A**. server.proxy is a feature of the Vite development server (and vite preview). The build output is just static files, so in production you need a reverse proxy that forwards /api, or React calls the API URL directly with CORS.

