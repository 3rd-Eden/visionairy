# Can the reverse rule work from one caller?

Start with the call you expect after an upgrade. Delete every copy of the old source from the rule's workspace. The inverse must still tell `labels('Tea')` from `labels('Tea', { count: 1 })`. Only the first caller should follow a change to the default.

## Prepare the check

Use Node.js 24 and a local Linux container engine with the Docker CLI at its normal Unix socket, `/var/run/docker.sock`. The [label example](../examples/check.mjs) also needs TypeScript 5.9.3. The checker has no npm dependencies.

Use a trusted Docker installation. For the first setup, pull the exact Node image below. This step contacts Docker Hub. The check itself never pulls an image.

```sh
docker pull docker.io/library/node@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
```

Run `node --test examples/check.mjs` from the skill folder. If Docker, the image or a required limit is missing, fix the setup. A check that cannot start gives no evidence of independence.

## Test your API

1. Copy [the test](../examples/check.mjs) into the project. Point its import at the installed [script](../scripts/round-trip.mjs) and keep [sandbox.mjs](../scripts/sandbox.mjs) beside that script. A local package with the same interface also supports `import { assertRoundTrip } from 'revertible'`.
2. Write both caller texts by hand. Include at least one real edit, a native call to the new API and a pair a lossy rewrite could merge. Use `expected` for what each caller should return or do. Collect relevant effects such as the number and order of calls. Do not generate the expected texts with the rule under test.
3. Put the [rule](../examples/rename.mjs) in its own ES module. Export `transform(source, { direction })`. For `forward` or `reverse` return exactly `{ source, edits, unresolved }` or a promise for that object. Use a positive integer count for a change and zero for unchanged text. For an ambiguous use, leave the input intact and list the sites. Test the refusal separately. Reserve standard output for the runner.
4. Set `rule` to the module path or file URL. The runner mounts it at `/rule/rule.mjs`. If it imports another file, map a relative destination such as `'parser.mjs'` to its local path or file URL in `files`. Use regular files only. Keep the fixtures, answers and test harness out of this map.
5. Give `observe.before` and `observe.after` trusted functions that accept one source string. The host calls them only after the text agrees exactly with its fixture. Use a new workspace for each observation. Never execute arbitrary project input on the host. For untrusted code, run the behavior tests in a separate sandbox.
6. Call `await assertRoundTrip({ rule, files, cases, observe })`. Each case takes `{ name, before, after, expected }`. The name is optional. Expect `{ checked, changed, unchanged }`. A thrown error fails the check. The optional `timeoutMs` sets the limit for each rule invocation. It defaults to 10 seconds.

## What a pass means

The check rejects a collision in either direction. For each case it compares both round trips, including a start from the independent new text. It repeats each direction on its own result. All six steps must produce the exact expected text and no unresolved sites. The repeated steps must make zero edits. The host checks both original callers and all four results against their expected behavior.

Each step runs once in a new [Docker container](https://docs.docker.com/reference/cli/docker/container/run/) with a read-only rule directory, a disposable working directory and [no external network](https://docs.docker.com/engine/network/drivers/none/). The next step gets only the checked text and the direction. It has no access to the prior process, its disk, the project checkout or its report.

The test author controls the fixtures, observers, rule files and Docker host. Review those inputs. A rule can contain a table of known answers. Vary private test values and include cases the rule author has never seen. A pass cannot establish correctness for all programs or future API changes.
