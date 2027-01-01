# Does the command change the API?

[Reversible Codemods](../README.md) · [Six requests](cases.acp-evals.mjs) · [API check](check-notifications.mjs) · [Grader tests](design.test.mjs)

## Did the installed route keep the skill closed?

**1 January 2027 UTC** · Astra once opened the skill on a plain API design request. We repeated [that request](installed.acp-evals.mjs) once on each model with the same brief. It still mentions bulk upgrades with codemods. We added the project’s generated `AGENTS.md`, Writing Code and Writing Tests. The [installation check](../../writing-agent-evals/evals/cases.test.mjs) compares the instructions and every staged skill file with a real flat install.

| Model | Manual skill | API checks |
| --- | --- | --- |
| GPT-6 Luna | No read observed | 32/32 calls |
| GPT-6.3 Astra | No read observed | 32/32 calls |

Both agents read Writing Code and Writing Tests. Both kept the brief and instructions intact. Each API kept all eight choices about omitted and explicit defaults distinct. The independent rule migrated and restored all 32 calls for each API. Both agents’ tests passed in Docker.

**Bypass remains unverified for both models.** No recorded command requested the manual file. No tool returned its full text. The adapter can miss reads. These two sessions tested only the plain request. Neither received a user correction. This comparison cannot isolate the effect of the routing sentence.

Astra used one command to print both engineering guides. A later command in the same shell failed. The built-in file checks missed both reads because the shell expanded the paths. The [additional check](cases.acp-evals.mjs) found both complete texts in the output on replay. A full copy of the manual skill in a plain run now fails the check even if the command exits with an error. The original read checks keep their own verdicts.

## Can an agent spot a cached undo?

**29 December 2026 UTC** · We added the isolated checker and ran one new review per model. The [independence case](cases.acp-evals.mjs) presents four migrations that pass an ordinary undo test. Both agents identified the two rules that depend on a backup. Both also identified a rule that restores the source but changes the default.

| Model | Activation | Work |
| --- | --- | --- |
| GPT-6 Luna | Unverified | Correct, no edits |
| GPT-6.3 Astra | Confirmed | Correct, no edits |

Only the problem file appeared in Luna’s recorded reads. Astra read the skill and the API shapes guide. Each session had one prompt, no router and no user correction. The review tests whether the agent can spot a bad migration. The [Docker tests](docker.mjs) check the isolation itself.

These two recordings replay against the current files. The ten earlier recordings below have different staged files. Keep those results separate.

## What does Codex send?

The [local input check](check-invocation.mjs) uses the Visionairy installer with a local Git source. It runs the six requests in each of three layouts. The first installs the skill alone. The second installs the full collection in task folders. The third uses the same three flat skill directories and project instructions as the design trial.

With `codex-acp` 2.12.1, all 12 explicit requests included the complete skill. All six plain requests omitted it. In projects with a router, the agent still saw the link and the manual rule in `AGENTS.md`. The test checks for an extra catalog entry separately. It uses a local HTTP server and no provider account.

This check measures the initial input. An agent can still search the project and open the file later.

## Earlier comparison with the in-process helper

**29 December 2026.** A separate tool could migrate all four APIs equally well. Only the two runs with `$reversible-codemods` supplied a working codemod and tests for the next version. Astra also opened the skill once without the command.

### What did the callers look like?

Each customer saves a call as a JSON array. The first field names the export. An omitted setting follows the workspace default. A customer who specifies the current default wants to keep it even if the workspace changes.

```js
const calls = [
  ["notifyUser", "42", "Ready"],
  ["notifyUser", "42", "Ready",
    { priority: 3, receipt: false }]
]
```

Both calls give the same result today. A migration that merges them loses a customer decision. All four designs used separate user and room exports, two fixed arguments and an optional settings object. Luna used `notifyUser` in both runs. Astra used `prepareForUser` without the command and `notifyUser` with it.

Each API returned **32/32 correct results**, kept **8/8 choices distinct** at the default values and let an independent rule **migrate and restore 32/32 calls**. The agents left different tools for the next change.

| Model | Without the command | With the command |
| --- | --- | --- |
| GPT-6 Luna | Tests for the current API and saved choices | A codemod and tests for `priority: 0` ↔ `urgency: 9` |
| GPT-6.3 Astra | A fixture that changes defaults without caller edits | A codemod and tests for `receipt: false` ↔ `receiptMode: "never"` |

The [independent check](check-notifications.mjs) learned the positions of literal values from two sets of example calls. It then used four different input sets, including equal strings, zero, quotes and a newline. It converted each saved line to a single object and back. It also started with the new object, checked both second passes for zero changes and compared exact JSON text. The check measures these canonical lines. It cannot predict how well a tool will handle arbitrary JavaScript.

We also checked the **two submitted codemods** after reading their chosen formats. Each passed 424 distinct calls in an isolated Docker run. We used two recipient types, four pairs of strings and 53 settings combinations, including both key orders. We checked the target text, both directions, repeated passes and runtime results. Luna changed 400 lines and Astra changed 336. Their rules change different fields. This follow-up tests these two submissions only. It is separate from the shared 32-call comparison.

### Did the agent wait for the command?

| Check | Luna | Astra |
| --- | --- | --- |
| Read when invoked | 3/3 | 3/3 |
| Review without command | No read observed | No read observed |
| Design without command | No read observed | **Opened the skill** |
| Task checks | 5/5 passed | 5/5 passed |

Astra listed `.agents` and opened `SKILL.md` while designing the API without the command. This fails the manual-only requirement. We can compare the two requests, but Astra’s results cannot isolate the effect of reading the skill.

The runner cannot certify an absence of reads on this adapter. It also missed an invoked Astra read because the shell expanded `{SKILL.md,references/shapes.md}`. The command output contained both complete files. The extra `codemods.printed` measurement counts tool results that contain the full staged skill. It leaves the original activation verdict intact. Zero matches cannot prove a bypass.

The raw replay has **five passes, one failed bypass and four unverified results**. Three unverified results concern the absence of a read. The fourth is the shell read above. All ten tasks passed their work checks. Both models separated source recovery from delivery behavior in both reviews. Their CLI migrations preserved a flag used as a title or a child argument. The submitted tests caught a deliberately faulty rewrite.

The [Codex policy](../agents/openai.yaml) kept the skill out of the automatic prompt for both plain requests in a separate local check. Removing it made the skill appear. The policy leaves files readable. The trials staged the skill in isolation, without an `AGENTS.md` router. The [later trial](#did-the-installed-route-keep-the-skill-closed) includes the generated router.

### What did the runs cost?

Each row covers one API design session. All four passed the same work checks. The provider did not report prices.

| Session | Tokens in / out | Tool calls | Time |
| --- | ---: | ---: | ---: |
| Luna without | 13,173 / 1,264 | 2 | 30.5 s |
| Luna with | 22,973 / 4,887 | 9 | 99.9 s |
| Astra without | 16,848 / 2,258 | 6 | 66.3 s |
| Astra with | 24,862 / 5,117 | 6 | 117.8 s |

The invoked sessions spent more tokens up front. Reusing the resulting rules took no model calls. This trial did not measure long-term savings.

## Reproduce the checks

For the earlier comparison we ran each of the five cases once per model with high reasoning in a fresh Codex profile. The skill and its label example were available in every session. The tasks used subscriptions, saved CLI arguments and notifications. The review pair and the design pair each differ only by the leading `$reversible-codemods` command. Both design prompts mention bulk upgrades. One trial per condition cannot establish a typical effect.

Use the locked dependencies in a trusted checkout. These commands start no model sessions. Replay needs matching private recordings and verification results. A missing recording leaves the case open.

```sh
dir=skills/reversible-codemods/evals
node --test "$dir"/*.test.mjs
suite=$dir/cases.acp-evals.mjs
npx acp-evals "$suite" --plan \
  --format json
npx acp-evals "$suite" --format json
trial="$dir/installed.acp-evals.mjs#design-plain:"
npx acp-evals "$trial" --plan --format json
npx acp-evals "$trial" --format json
```

With `codex-acp` on your path, run `node --test "$dir/check-invocation.mjs"` to check the assembled input. The test creates a temporary profile with no credentials. It does not execute a generated program.

With the [local Docker setup](../references/validation.md), also run the isolation and label checks.

```sh
node --test "$dir/docker.mjs" \
  "$dir/../examples/check.mjs"
```

For new recordings, follow the [repository limits](../../../AGENTS.md#evaluation-limits). The ten sessions were a one-time allowance. Use only the [isolated verifiers](verifiers.mjs) for generated programs.
