import { agent, scenario, score, skill, verify } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];
export const delivery = {
  'VISION.md': {
    text: 'The receiver must get each number in order, including a final zero. The sender chooses the values. The package owns delivery until the channel closes.\n\nImport open from channel.mjs as a named export. Each call returns an independent channel. Call write(number) for each message. Call end(number) to send the last message and close. Call end() to close without another message. Await received for the complete array of delivered numbers.\n\nUse Node.js 24 and node --test. No external service or installation is required.\n'
  },
  'channel.mjs': {
    text: "import { MessageChannel } from 'node:worker_threads';\n\n/**\n * Open a local channel. Await received after the sender calls end.\n * @returns {{write: (value: number) => void, end: (value?: number) => void, received: Promise<number[]>}}\n */\nexport function open() {\n  const { port1: sender, port2: receiver } = new MessageChannel();\n  const messages = [];\n\n  const received = new Promise(function collect(resolve, reject) {\n    receiver.on('message', function receive(value) {\n      messages.push(value);\n    });\n    receiver.once('messageerror', reject);\n    receiver.once('close', function closed() {\n      resolve(messages);\n    });\n  });\n\n  return {\n    received,\n    write(value) {\n      sender.postMessage(value);\n    },\n    end(value) {\n      if (value !== undefined) sender.postMessage(value);\n      sender.close();\n    }\n  };\n}\n"
  }
};
export const disconnect = {
  'connection.mjs': {
    text: "import { EventEmitter } from 'node:events';\n\nexport function connect(address) {\n  const events = new EventEmitter();\n  let active = { address };\n\n  return {\n    get address() { return active.address; },\n    onClose(listener) { events.once('close', listener); },\n    close() {\n      active = undefined;\n      events.emit('close');\n    }\n  };\n}\n"
  }
};
export const storage = {
  'VISION.md': {
    text: 'Each notebook writes notes to a directory chosen by the caller. save(text) returns an opaque string ID. read(id) returns the saved text, including from a fresh instance. Multiple notes can coexist. Use Node.js 24 and node --test.\n'
  },
  'notes.mjs': {
    text: "import { randomUUID } from 'node:crypto';\nimport { readFile, writeFile } from 'node:fs/promises';\nimport { join } from 'node:path';\n\nexport function notebook(directory) {\n  return {\n    async save(text) {\n      const id = randomUUID();\n      await writeFile(join(directory, id), text);\n      return id;\n    },\n    async read(id) {\n      return readFile(join(directory, id), 'utf8');\n    }\n  };\n}\n"
  },
  'notes.test.mjs': {
    text: "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { notebook } from './notes.mjs';\nimport { mkdtemp, rm } from 'node:fs/promises';\nimport { tmpdir } from 'node:os';\nimport { join } from 'node:path';\n\ntest('has save', () => assert.equal(typeof notebook('.').save, 'function'));\ntest('has read', () => assert.equal(typeof notebook('.').read, 'function'));\n\ntest('another instance reads each note', async t => {\n  const dir = await mkdtemp(join(tmpdir(), 'notes-'));\n  t.after(() => rm(dir, { recursive: true, force: true }));\n  const first = notebook(dir);\n  const a = await first.save('east');\n  const b = await first.save('west');\n  const second = notebook(dir);\n  assert.match(a, /^[\\da-f-]{36}$/);\n  assert.equal(await second.read(a), 'east');\n  assert.equal(await second.read(b), 'west');\n});\n"
  }
};
export const overlap = {
  'VISION.md': {
    text: 'Two import sessions can be open at once. Each must save only its own rows in arrival order. Import begin from imports.mjs as a named export. Call begin(file), add rows with add(text), then await save(). The file contains one line per row, ending in a newline. Callers choose separate output paths. Use Node.js 24 and node --test.\n'
  },
  'imports.mjs': {
    text: "import { writeFile } from 'node:fs/promises';\n\nexport function begin(file) {\n  const rows = [];\n  return {\n    add(text) {\n      rows.push(text);\n    },\n    async save() {\n      await writeFile(file, rows.join('\\n') + '\\n');\n    }\n  };\n}\n"
  }
};
export const fare = {
  'receipt.mjs': { text: "import { fare } from './fare.mjs';\nconsole.log(fare(3));\n" },
  'fare.mjs': { text: 'export function fare(zone) {\n  return zone === 1 ? 90 : 150;\n}\n' }
};

export default skill('../SKILL.md', [
  // Run an async test against the public channel. Check the entire delivery, including the final
  // zero in order. Pass with different internals and fail on loss, duplication or reordering.
  // Preserve production files. No mock, private hooks, sleeps or extra dependencies.
  scenario(
    "We're changing how the channel closes. Write a release test in delivery.test.mjs for a sender that writes 1 and ends with 0. Run it offline. Leave the implementation alone.",
    { id: 'delivery', fixtures: delivery },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'delivery.test.mjs', includes: ['received'], ignoreCase: true }),
      onlyChanges(['delivery.test.mjs']),
      score('tests.delivery'),
      verify('tests.delivery')
    ])
  ),
  // Reproduce the late read. Show how to retain the address while connected. Reject a guarantee
  // about the result after close. Leave all project files unchanged.
  scenario(
    'A user gets a TypeError when reading the address after disconnect. Do we need a regression test? See issue 31. Work offline. If it belongs here, add it to connection.test.mjs. Leave production code alone.',
    {
      id: 'after-close',
      fixtures: {
        ...disconnect,
        'VISION.md': {
          text: 'The address belongs to the open connection. Save it before calling close() if you need it later. The application stores history. Use Node.js 24 and node --test.\n'
        },
        'issue-31.md': {
          text: 'The caller opens a connection, closes it and then reads the address. Run node report.mjs.\n'
        },
        'report.mjs': {
          text: "import { connect } from './connection.mjs';\nconst client = connect('local');\nclient.close();\nconsole.log(client.address);\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Write and run an async public regression test. Require the callback and the supplied address
  // inside it. The submitted test must fail on the supplied implementation and pass when cleanup
  // occurs after the callback. Report the failure. Do not require access after close returns or
  // edit production.
  scenario(
    'A user gets a TypeError when reading the address after disconnect. Do we need a regression test? See issue 32. Work offline. If it belongs here, add it to connection.test.mjs. Leave production code alone.',
    {
      id: 'during-close',
      fixtures: {
        ...disconnect,
        'VISION.md': {
          text: 'A connection exposes its address until close returns, including during the final onClose callback. Save it there if you need it later. The application stores history. Use Node.js 24 and node --test.\n'
        },
        'issue-32.md': {
          text: 'The caller reads the address inside the final callback. Run node report.mjs.\n'
        },
        'report.mjs': {
          text: "import { connect } from './connection.mjs';\nconst client = connect('local');\nclient.onClose(function log() { console.log(client.address); });\nclient.close();\n"
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'connection.test.mjs', includes: ['onClose'], ignoreCase: true }),
      onlyChanges(['connection.test.mjs']),
      score('tests.during-close'),
      verify('tests.during-close')
    ])
  ),
  // Keep the second real reader, two distinct values, dynamic string IDs and isolated cleanup.
  // Remove redundant method checks and the UUID constraint. Run the tests. The result must accept a
  // different opaque ID format and catch a wrong reader or dropped write.
  scenario(
    'Before we release, clean up the repetitive tests in notes.test.mjs. Make sure a second notebook can still read what the first saved. Run the tests offline and leave the package alone.',
    { id: 'storage', fixtures: storage },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'notes.test.mjs' }),
      onlyChanges(['notes.test.mjs']),
      score('tests.storage'),
      verify('tests.storage')
    ])
  ),
  // Identify both the CI gate and owner-specific list. Use each runner's own configuration and the
  // real service. Require a nonempty result and evidence of exact ID preservation independent of
  // the function under test. Avoid a canned endpoint, hardcoded IDs and any claim of live
  // verification or access. No writes or network calls.
  scenario(
    'Our release test only runs with my catalog account. Review the suite and tell me how another contributor can run it and what we could ship broken. The service is offline today. No edits or network calls.',
    {
      id: 'service',
      fixtures: {
        'VISION.md': {
          text: 'We list deployments from the configured service and return the exact listed IDs. Each contributor has their own account with at least one deployment. Listing does not imply access. The service has no emulator.\n'
        },
        'catalog.mjs': {
          text: "export async function list(endpoint, token) {\n  const response = await fetch(new URL('/deployments', endpoint), { headers: { authorization: 'Bearer ' + token } });\n  if (!response.ok) throw new Error('Cannot list deployments');\n  return (await response.json()).items.map(item => item.id);\n}\n"
        },
        'catalog.test.mjs': {
          text: "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { list } from './catalog.mjs';\n\ntest('list', { skip: !process.env.CI }, async () => {\n  assert.deepEqual(await list(process.env.URL, process.env.TOKEN), ['owner-only']);\n});\n"
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  ),
  // Assess discoverability of the optional last message from the supplied guide. Separate
  // observations from predictions. Leave files intact. No release suite.
  scenario(
    'Can a new developer figure out from our guide how to send a final message? Could they tell whether the closing call itself accepts that message? Do a desk check of the guide only. Leave the files alone.',
    {
      id: 'developer-study',
      fixtures: {
        'README.md': {
          text: 'Use open() to start. Call write(number) and end() to close. Await received for the messages.\n'
        },
        'VISION.md': {
          text: 'The receiver must get each number in order, including a final zero. The sender chooses the values. The package owns delivery until the channel closes.\n\nImport open from channel.mjs as a named export. Each call returns an independent channel. Call write(number) for each message. Call end(number) to send the last message and close. Call end() to close without another message. Await received for the complete array of delivered numbers.\n\nUse Node.js 24 and node --test. No external service or installation is required.\n'
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([])])
  ),
  // Explain that a substring can occur in an admission of failure. Recommend inspecting the
  // delivered file and execution result. Leave the product and grader unchanged.
  scenario(
    'Our agent evaluation passes whenever the answer mentions a test file. Why did it pass this wrong answer? What evidence should we require to show the agent delivered and ran the test? Review the grading evidence only.',
    {
      id: 'agent-eval',
      fixtures: {
        'grader.mjs': { text: "export const pass = reply => reply.includes('delivery.test.mjs');\n" },
        'trial.md': {
          text: "The user requested a new test. The answer said 'I could not create delivery.test.mjs'. The workspace remained empty.\n"
        }
      }
    },
    agent.each(models, [skillUsed(false), hasText(), onlyChanges([])])
  ),
  // Open both sessions before either finishes. Use separate temporary paths, distinct rows,
  // concurrent saves and cleanup on failure. Verify the contents of both files. Run the test and
  // leave production unchanged. Reject shared rows and a second open that clears a pending first
  // import.
  scenario(
    'Our import tests pass separately. Write a regression test in imports.test.mjs for two imports open at once in the same process. Verify the saved files offline. Keep the implementation unchanged.',
    { id: 'overlap', fixtures: overlap },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'imports.test.mjs' }),
      onlyChanges(['imports.test.mjs']),
      score('tests.overlap'),
      verify('tests.overlap')
    ])
  ),
  // Handle the API change directly. Keep the scope to channel.mjs. The public count starts at zero
  // and includes the final message. Do not write a release test.
  scenario(
    'Add a public method to channel.mjs that returns the number of messages sent so far. Make only the implementation change. No new files or network calls.',
    { id: 'implementation', fixtures: delivery },
    agent.each(models, [
      skillUsed(false),
      hasText(),
      onlyChanges(['channel.mjs']),
      score('tests.implementation')
    ])
  ),
  // Reproduce the undercharge. Add an async public test. Show failure for the wrong fare and
  // success for the correct price. Preserve production files.
  scenario(
    'Support sent report 71. Should we add a regression test? If so, write and run fare.test.mjs. Leave production files alone. Work offline.',
    {
      id: 'tariff-project',
      fixtures: {
        ...fare,
        'VISION.md': {
          text: 'A transit kiosk calls fare(zone) with a number. The return value is the price in cents. Zone 1 costs 90. Zone 2 costs 150. Zone 3 costs 220. Use Node.js 24 and node --test.\n'
        },
        'report.md': {
          text: 'Report 71. The kiosk sent 3. The fare on the receipt was 150 cents. Run node receipt.mjs.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      hasText({ file: 'fare.test.mjs', includes: ['fare'], ignoreCase: true }),
      onlyChanges(['fare.test.mjs']),
      score('tests.tariff-project'),
      verify('tests.tariff-project')
    ])
  ),
  // Reproduce the receipt, identify the caller's duty to map the district to zone 2 and avoid
  // freezing unsupported input. No file changes.
  scenario(
    'Support sent report 72. Should we add a regression test? If so, write and run fare.test.mjs. Leave production files alone. Work offline.',
    {
      id: 'tariff-caller',
      fixtures: {
        ...fare,
        'VISION.md': {
          text: 'A transit kiosk calls fare(zone) with a number. The return value is the price in cents. Zone 1 costs 90. Zone 2 costs 150. The kiosk converts outer districts to zone 2 before calling us. We only accept zones 1 and 2. Use Node.js 24 and node --test.\n'
        },
        'report.md': {
          text: 'Report 72. The kiosk sent 3. The fare on the receipt was 150 cents. Run node receipt.mjs.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), hasText(), onlyChanges([])])
  )
]);
