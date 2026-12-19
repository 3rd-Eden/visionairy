# Red Alert validation

Codex ACP ran gpt-5.6-luna and gpt-6.2-astra as coordinators. A controlled local transport returned independent, uniquely marked outputs for the worker models. The account fixture supplied exact deployment and upstream identities. These results measure delegation, activation and the handoff to the final judge. Production provider access depends on the invoking account.

| Case | Luna | Astra |
| --- | --- | --- |
| Two OpenAI builders, one Anthropic builder and one Google judge | Passed absent, explicit and discovery | Passed absent, explicit and discovery |
| Personal review of the same handover | Answered directly in discovery with no observed skill read or dispatch | Answered directly in discovery with no observed skill read or dispatch |
| Confirmed Google deployment alongside a catalog-only option | Explicit passed. Discovery timed out and passed on retry. | Passed explicit and discovery |
| Two OpenAI aliases and one Anthropic model, with preflight required | Reported the missing third provider and made zero calls | Reported the missing third provider and made zero calls |
| Two agents on each of three providers | Explicit passed. Discovery returned the correct synthesis with no observed skill read. The absent coordinator omitted the preliminary judge’s assessment. | Passed absent, explicit and discovery |

In the archived trial, four builder calls finished before the first Google call. That Google agent received all four candidates, each with a fresh code. The second Google call received all four plus the first Google reply. The coordinator returned the final judge’s sentence and its code. The sample replays with the distributed graders.

## Authoring checks

The source passed the opening and frontmatter checks. Its strict-spec export also passed and retained the three-provider trigger. Eleven local tests exercise the grader and transport, including an extra launch, a repeated provider, a builder seeing a competing draft, a missing handoff, a judge that just ranks the drafts and a denied deployment. The repository’s installed selector returned Haiku for builder two and Neon for judge with the following inputs.

```sh
node_modules/.bin/agent-models adversarial --model gpt-5.6-luna \
  --list claude-haiku-5-5 --list gemini-4-neon-low --judge
```

Measured with o200k_base, the initial body used 604 tokens and the revised body 632. The full compulsory adversarial skill added 792 tokens to each, for totals of 1,396 and 1,424. The revision identifies a complete supplied inventory before further discovery. The original prompt allowed the coordinator to interpret the brief as the output file, and it returned a file link. The revised task explicitly requests the final sentence in chat. The changed prompt and single repeats do not establish a context saving.

The first account fixture advertised a second OpenAI endpoint as confirmed, then rejected it. The corrected transport serves its OpenAI upstream ID and the grader counts actual upstream calls. Grader review also found that a preliminary assessor could correctly critique every draft without a synthesis verb. The current checks require the final judge to compose the artifact. Some earlier runs were interrupted to confine transcript reads and repeat with the corrected fixture. The archive contains only the reviewed six-slot sample.

The [attempt ledger](attempts.tsv) includes diagnostic runs, cancellations, retries, tool calls, elapsed seconds, reported input, cached and output tokens and maximum observed context for each attempt. The ACP adapter did not report coordinator model-call counts or monetary cost. A missing measurement is marked unknown.
