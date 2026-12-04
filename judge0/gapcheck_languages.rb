# Gap Check: extra language loaded by db/seeds.rb after the stock lists.
# Judge0 CE 1.13.1 only ships Node.js 12.14, which rejects syntax the modules
# teach (`err.status ?? 500`). Node 22 matches the Gap Check server.
# NODE_PATH exposes the shared libraries (Express 4) to student code and drivers.
@languages ||= []
@languages += [
  {
    id: 1063,
    name: "JavaScript (Node.js 22.20.0)",
    is_archived: false,
    source_file: "script.js",
    run_cmd: "NODE_PATH=/usr/local/judge-libs/node_modules /usr/local/node-22.20.0/bin/node script.js"
  }
]
