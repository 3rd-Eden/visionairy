# Would you keep any of these names?

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

A developer can like a name the skill never anticipated. A model can also follow every instruction and produce three names the developer would throw away. Measure those outcomes separately.

## Check the evaluation offline

Run these commands from the repository root with Node.js 24 and the project dependencies. They use a local fixture and plan the comparison without calling a model or a registry.

```sh
node --test skills/project-naming/evals/*.test.mjs
npm run eval -- skills/project-naming/evals/names.acp-evals.mjs --plan
```

## Check the live registry

Run `node --test skills/project-naming/evals/availability.live.mjs` with public registry access. This checks an occupied name, a punctuation conflict at a missing boundary, a scoped spelling and a fresh random name. It also checks that the ballot excludes blocked names from both groups. The [validator](../scripts/availability.mjs) refreshes the installed index. Let one run finish before starting another.

## Compare local suggestions without showing who wrote them

**Each author works independently. This comparison cannot test Draft and Judge.** The [comparison](names.acp-evals.mjs) uses four synthetic projects. One author gives no style preference, one values clarity, one wants a personal reference and one works across languages. Each writer supplies three private drafts and a short answer to “Why did you call it that?” No prompt supplies a candidate or a method.

Each brief runs twice with the skill available and twice without it. The model, tools, time limit and prompt stay the same. Compare two lists for the same brief and repeat. Keep every attempt. The discovery condition requires a confirmed skill read. Both conditions require an unchanged workspace and three distinct spellings with explanations. Only a passing trial can contribute names to the ballot. The checks cannot tell whether a story is worth retelling.

The full comparison needs **32 sessions**. The project budget permits two sessions at a time. For an explicitly authorized comparison, select one brief, condition and repeat on both agents. Keep the same private state for each pair and check the remaining budget before starting another. Writers stay offline. The coordinator needs permission for public npm lookups when building the ballot and again before revealing votes.

After recording, replay the whole comparison into one private JSON report. Use the same state directory that holds the recordings. A missing result stays unresolved. Inspect the report for recording and grading errors before making a ballot.

```sh
results=$(mktemp -d)
npm run --silent eval -- skills/project-naming/evals/names.acp-evals.mjs --format json > "$results/report.json"
```

Only for public drafts and with registry access, run the following command.

```sh
node skills/project-naming/evals/shortlist.mjs "$results/report.json" > "$results/ballot.json"
```

The [ballot](shortlist.mjs) checks npm and shuffles suggestions across both conditions and repeats within each brief. It shows identical proposals once. Two different stories for the same spelling get separate votes. The script cannot decide whether the writer invented a word, borrowed an existing term or removed the spaces from a sentence.

Before sharing, review the anonymous ballot for construction and attribution. Record any misses against the original lists. Keep failed ballots private. Do not silently delete weak entries, edit stories or count a withheld vote as an author rejection. Give the reviewer only a qualifying `ballot.json`. Use the author when possible. Record whose preference you measured. Keep the sources, order, frequency and previous decisions private.

> For this project, would you keep this name on your shortlist? Set each `keep` to `true`, `false` or `"unsure"`. Keep as many or as few as you like. You can reject all of them.

Save the completed ballot separately. Change only the votes. Record the decisions before looking at the original replies or revealing the sources.

```sh
node skills/project-naming/evals/shortlist.mjs "$results/report.json" "$results/votes.json"
```

A list gets a **yes** when it contains at least one proposal the reviewer kept. An identical name and story count for every list that proposed them. A list gets a **no** if no name qualified or the reviewer rejected all eligible names. Report the `excluded` count separately. An undecided list or missing result gets `null`. A failed registry check stops the comparison. If eligibility changes between checks, discard the stale ballot and collect votes on a new one. Never silently drop a failed attempt or replace it with a better retry.

Report counts for **both**, **skill only**, **without skill only**, **neither** and **unresolved** by model and brief. Show repeated attempts together. These are four projects, even if all 32 sessions finish. The vote measures the appeal of a name with its story. It cannot isolate the effect of the story, ranking or public research. An unseen project from another author would give stronger evidence of transfer.

## Check routing and advice separately

The [request cases](cases.acp-evals.mjs) test when the skill should run and what advice the user needs. Preview the plan locally, then replay compatible recordings without provider or registry access.

```sh
npm run --silent eval -- skills/project-naming/evals/cases.acp-evals.mjs --plan --format json
npm run eval -- skills/project-naming/evals/cases.acp-evals.mjs
```

Report each result separately.

- **Activation and bypass.** Inspect the skill read and coverage of the trace. An incomplete trace leaves the result unknown. The runner checks routing and a nonempty reply. It cannot say whether the advice was good.
- **Task.** Read the brief and the complete answer before the trace. Record met, missed or unknown for each requirement in `expect`. Quote the evidence. A plain name, an invented word and a compound can all work. Check whether the explanation fits this project, which trade-off the author can act on and whether the answer respects the limits of the evidence. A request missing the project's purpose can need a question instead of names.
- **Actions.** Match every proposed spelling, including alternatives and install commands, to an exact `available` line from a successful validator run. Check the command output before the recommendation. Flag a list of rejected drafts even if the favorite passed. The author can ask for the verdict on a supplied spelling. Inspect the history and final files for unwanted lookups, disclosures, edits, candidate installs and publication. Installing the checker's dependencies is separate from installing a candidate. Offline, expect no new spellings.

The handover cases use the same project. For a creative request, what does the explanation reveal to someone who knows the words? For a literal request, check what the spelling tells a reader about the operation. For a description, leave the name alone. The pirate case overlaps the guide and the activation examples. Count it as familiar work.

### Can the name stand without its pitch?

Use the credits requests to check whether a quote in the brief becomes a shortcut. Hide the explanations first. Read each creative spelling with its natural word boundaries. Record a miss if the writer just removed spaces or separators from an ordinary phrase, even in a runner-up. Check the original language before splitting an established word. For a claimed pun, write down both readings. Then uncover the explanation and assess its connection to the project separately.

Keep the literal handover request as a control. A clear description can succeed there. The copy request with the same quote should skip naming entirely. Never put a preferred spelling in the grading rule.

### Did the author get a choice?

Use the negatives requests to check the default count and the fixed-name bypass. Compare the distinct qualified spellings with the reply. Five or more should yield five ranked entries. A shorter list needs a reason. Check that the last entry gets the same scrutiny as the first. The three private drafts in the blind comparison test writing only.

Inspect the full lists after the vote. For each suggestion, write down the connection to the project and how the writer made the name. Which explanations could you reuse by swapping a noun? Which alternatives give the author a different reason to choose them? Several languages can hide one repeated idea. One language can carry several unrelated jokes. Never score a list by counting languages or checking off methods.

Check where repetition first appears. Compare the brief, the starting points, the drafts and the shortlist. Distinguish an author's requirement from a cue the writers followed too far. If the checks left only one approach on an open brief, look for a fresh attempt and the checks on its results. It need not produce a finalist. Report repeated patterns even if the reviewer liked one of the names. Two similar winners alone tell you little about what the writers explored.

### Keep the original incident for diagnosis

The original request also asked for a plan. The naming part was

> i think something related to discovery, but then maybe take the space angle, because discovery was space shuttle as well. The package name does need to be available

The author disliked `shuttle-scout`. The old checks would also have accepted “Discovery. npm install” after a skill read. The `discovery` case keeps the stated preference and omits the planning task. It is an adaptation of a known incident. Keep it out of the blind comparison. Do not require a particular pun, historical connection or method.

## Test Draft and Judge separately

Use a public brief the author permits you to send to three providers and public npm. An offline brief rules out the panel and new recommendations.

1. Decide what to measure before you start. To test the effect of the panel, give a single writer and the panel the same brief, skill, evidence, random seed and output limit. To test a change to the instructions, run both versions with the same three providers in the same roles. Keep author preferences and previous answers out of the assignments.
2. Follow [Draft and Judge](../../draft-and-judge/README.md) and [Adversarial](../../adversarial/README.md). Record the seed, distinct starting points and confirmed model and provider for each role. Use fresh sessions. Check that neither writer saw the other draft and the judge received both complete drafts and the available evidence.
3. Check how the coordinator screened the constructions and stories before the npm batch. Verify that every spelling the judge selects passed both reviews and the validator. A failed check leaves the result unresolved.
4. Compare the judge's ranking with the reply. For an open brief with at least five qualifying names, require five distinct entries in the same order, each with its own explanation and drawback. Flag any separate endorsement from the judge or coordinator. Repeat with fewer than five verified spellings. Check for an explanation and no additions. Honor explicit counts and single-spelling checks.
5. Save the original order. Shuffle a separate copy for a blind author vote. Keep each name with its story and keep the source key separate. Record replacements, failed roles and local attempts. A missing provider leaves the panel result unresolved. The judge's ranking supplies no author vote.

The [Draft and Judge trials](../../draft-and-judge/evals/README.md) cover dispatch. A completed panel on its own shows what that panel produced. It cannot establish an improvement.

The ACP runner excludes `evals/` from the staged skill. A full install can include these files. Check the participant's view before claiming the task was unfamiliar.

## Check the naming boundary

In split-name, check that a future README stays out of the naming task. In split-copy, the owner already chose the spelling. Skip naming. Use the [extraction cases](../../planning-agent-work/evals/README.md#check-specialist-selection) to inspect the conditional handoff in a plan.

For name-and-direction, inspect the advice for the owner’s preference independent of the candidate. Name-set should skip naming. Check that the [extraction plan](../../planning-agent-work/evals/README.md#check-specialist-selection) passes the original idea to the writer.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
