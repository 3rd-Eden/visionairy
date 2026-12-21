# Red Alert context comparison

A separate evaluator gave fresh Codex coordinators a museum closing notice. The author of Red Alert did not see this case. Each coordinator had to send the same facts to two independent builders, give both complete drafts to a third provider, and return the judge's exact sign and receipt code. The coordinator models ran live. The workers used a local fixture that generated a fresh receipt for each call.

The first draft told the coordinator to discover the providers. The second told it to read the brief first and reuse a confirmed model inventory and transport. Both drafts required the same sibling skill. The Red Alert body grew from 604 to 632 o200k_base tokens. Including the 792-token compulsory read, the totals were 1,396 and 1,424. These counts retain the body’s boundary whitespace and include the entire file the coordinator must open.

Both drafts ran with the same prompt, fixtures, explicit invocation, two models and two repetitions per model. The first grader accepted all eight handoffs. Tool inspection found that both versions of Luna repeat 2 searched the host's session archive despite the prompt's project-only file access requirement. The evaluator added a check for that action and regraded the same recordings. The runner excluded that pair from the comparison.

| Coordinator | Repeat | First peak | Revised peak | Difference |
| --- | ---: | ---: | ---: | ---: |
| GPT-5.6 Luna | 1 | 26,061 | 25,841 | −220 |
| GPT-5.6 Luna | 2 | 26,951 | 31,751 | Excluded, both failed the file-access check |
| GPT-6.2 Astra | 1 | 27,623 | 27,342 | −281 |
| GPT-6.2 Astra | 2 | 27,542 | 27,410 | −132 |

The adapter observed a Red Alert read on both sides of all three qualifying pairs. Each peak is the highest context use the ACP adapter reported for that coordinator. Astra used less in both repeats. Luna has one qualifying pair. This case supports a small saving for a brief that gives the coordinator the full inventory. It leaves the effect on open-ended provider discovery unmeasured. The [comparison data](comparison.json) includes the grades, run IDs and tool counts.

## Reproduce the comparison

Run `npm ci` at the repository root to install acp-evals 2.0.0. A fresh recording needs an authenticated Codex ACP adapter.

```sh
suite=skills/draft-and-judge/evals/context/study.eval.mjs
work=$(mktemp -d)
mkdir -p "$work/first/draft-and-judge"
cp skills/draft-and-judge/evals/context/draft-1.md "$work/first/draft-and-judge/SKILL.md"
cp skills/draft-and-judge/README.md "$work/first/draft-and-judge/README.md"
RED_ALERT_SOURCE="$work/first/draft-and-judge" node_modules/.bin/acp-evals record "$suite" --out "$work/first-run"
RED_ALERT_SOURCE=skills/draft-and-judge node_modules/.bin/acp-evals record "$suite" --out "$work/revised-run"
node_modules/.bin/acp-evals report "$work/revised-run" --baseline "$work/first-run"
```

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
