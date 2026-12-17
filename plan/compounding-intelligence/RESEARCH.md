# Can a better plan change which model can do the work?

Evidence review · 17 December 2026

**Yes, in some settings.** A stronger model can improve another model's success rate by giving it a plan. The cost question is separate. A team can solve more tasks, spend more per attempt and still spend less per solution. It can also lose to one model with a good plan.

This targeted review started with the proposed approach. It covers experiments on code generation, repository repair, delegation and recovery, plus reports from teams that run software factories. Most studies are recent preprints. The calculations use published tables. Their results leave the effect on Astra and Luna open.

## Can the same worker do better with guidance?

**A plan before the first edit.** In [PAUSE, sections 4.2 and 4.3](https://arxiv.org/html/2610.29870), Patel and colleagues let Qwen3-Coder explore a repository. When it first tried to edit source, GPT-5.6 Sol could inspect the task and the record of that exploration and return a repair plan. Qwen retained its workspace and continued the work.

In SWE-agent, the unassisted worker resolved 251 of 500 SWE-bench Verified issues. With that intervention, it resolved 325. That is a net gain of 74 issues, or 14.8 percentage points. The authors report planner charges and executor tokens separately. Those figures do not establish an overall saving.

**A second try with the same worker.** Table 4 of the same paper gives a more useful comparison for escalation. The authors restored eligible failed OpenHands runs to a checkpoint before the first edit. They kept the remaining executor budget fixed.

| What changed at the checkpoint | Qwen3-Coder recoveries | Devstral Small recoveries |
| --- | ---: | ---: |
| Resume without a plan | 9 / 223 | 14 / 174 |
| Ask the worker to reconsider | 13 / 223 | 17 / 174 |
| Get a plan from another instance of the worker model | 12 / 223 | 20 / 174 |
| Get a plan from GPT-5.6 Sol | 79 / 223 | 53 / 174 |

This subset excludes failures the authors could not restore. The planner used evidence from the worker's investigation. The experiment leaves open how well a packet written before any investigation would work. It also leaves open whether the planner should take over the implementation.

**A plan before a fresh coding attempt.** [Wang and colleagues, tables 3 and 4](https://arxiv.org/html/2611.04320) gave the coder the original problem plus a plan. With GPT-5.6 Sol planning, Qwen3-4B went from 24.57% to 50.10% on 175 LiveCodeBench tasks and from 24.88% to 34.56% on 217 Code2Bench tasks. Direct generation ran once. The authors averaged the results of three sampled plans per problem. These were self-contained Python tasks. The study did not measure cross-file integration or total delivery cost. Some pairings hurt performance. On LiveCodeBench, Qwen3.8-27B fell from 58.29% to 50.86% with a Qwen3.5-27B plan.

## Where does delegation pay for itself?

**Try the plan without adding workers.** [Partial Routing, table 3 and appendices J and L](https://arxiv.org/html/2611.33402) compared GPT-6.1 Sol and GPT-6 Luna on 23 held-out Terminal-Bench tasks, twice each. The plan was one reusable breakdown for the benchmark. The authors developed it from prior runs. It was less specific than an individual handoff.

| Configuration | Pass rate | Mean cost per attempt | Approx. cost per pass |
| --- | ---: | ---: | ---: |
| Luna alone | 8.7% | $0.39 | $4.49 |
| Sol alone | 54.3% | $1.17 | $2.15 |
| Sol with the breakdown, working alone | 58.7% | $0.99 | $1.69 |
| Sol with guided delegation to Luna, δ = 0.75 | 60.9% | $1.19 | $1.95 |

The last column divides the estimated cost of all 46 runs by the implied pass count in each row (4, 25, 27 and 28). Costs use rounded paper values and exclude creating the initial profile. The last two rows differ by one pass. Median elapsed time was 14 minutes for Sol alone and 69 minutes with guided delegation. On ten held-out ViBench applications, a different pairing improved mean score and cut mean cost. These small samples support testing both strategies on each kind of work.

**The job changes when the interface is known.** [Samway and colleagues, sections 5–6 and appendices C.6 and C.13](https://arxiv.org/html/2610.17471) studied 200 ProgramBench tasks. The agent had to infer behavior from an executable and documentation. With GPT-5.6 Sol leading, the solo score was 0.58 at $0.38 per task. With asynchronous GPT-5.6 Luna workers on implementation, the score was 0.56 at $0.45. Using those workers for investigation and planning gave 0.60 at $0.50. On Commit0-Lite, which supplied function stubs and tests, implementation was the best stage to delegate in eight of ten settings. That comparison covered only 16 tasks with one run per setting. The two benchmarks differ in more than the instructions.

**Try the cheapest model first.** [Zhou and colleagues, sections IV–V](https://arxiv.org/html/2611.24324) simulated a cascade from GLM-4.7-Flash to GLM-4.7 using recorded SWE-bench Verified runs. At the longest timeout, estimated GPU use fell from 2,585 to 2,160 GPU-hours, a 16.4% reduction. Mean elapsed time rose from 41.6 to 84.5 minutes. The simulation could use the benchmark tests to detect failure and restarted the larger model from scratch. A coordinator needs a trustworthy failure signal to reproduce this policy. GPU-hours do not give an API bill.

## How much extra planning would pay for itself?

On 17 December 2026 the standard short-context API rates for one million text tokens were as follows. The last column prices an illustrative call with 10,000 uncached input tokens and 2,000 output tokens.

| Model | Input | Cached input | Output | Example call |
| --- | ---: | ---: | ---: | ---: |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | $0.10 | $0.01 | $0.50 | $0.002 |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | $2.00 | $0.10 | $10.00 | $0.040 |
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | $8.00 | $0.40 | $40.00 | $0.160 |

Suppose the product conversation is common to both workflows. The extra cost of turning those decisions into ten assignments is one example Astra call. Avoiding four example Sol calls would cover that expense. Avoiding five would save $0.04. Avoiding one example Astra takeover would also break even. This assumes equal acceptance and no other change in costs. A longer prompt, repeated integration or a more expensive review can change the answer.

The 80-fold difference between Luna and Astra applies to equal volumes of uncached input and output at these rates. An agent turn can involve multiple calls. Measure the actual input, cache reads and writes, output, tools, retries and verification for each run. [Codex plan usage and credits](https://learn.chatgpt.com/docs/pricing) have separate accounting. Keep monetary charges, subscription capacity and elapsed time separate.

## What does a score leave out?

Some benchmarks have useful evidence behind the headline number. [Liu and colleagues](https://arxiv.org/abs/2509.13941) examined 150 failed issue attempts by hand. A trace can show the first wrong step. A separate attempt with one change to the instructions can test whether that change would help. The trace alone cannot answer that question.

- **Handoff quality.** [Handoff Debt, sections 5–6](https://arxiv.org/html/2606.02875) compared four ways of resuming 181 checkpoints from 75 issues. Notes reduced repeated work. Full traces sometimes produced better completion rates. Keep the important facts in the assignment and preserve a route to the exact failure output when a summary leaves something out.
- **Test quality.** [TDFlow, section 4.2](https://aclanthology.org/2026.eacl-long.70.pdf#page=6) found a large gap between resolving supplied benchmark tests and resolving issues with agent-generated tests. The supplied tests give the worker extra information. Check that a proposed assertion would reject a plausible wrong result before relying on it.
- **Repeatability.** [Why LLM Routing Is Hard, section 5](https://arxiv.org/html/2612.26120) found that apparent advantages often shrank on fresh attempts. If two workers win different tasks once, chance can explain part of the difference. Use different tasks to choose a policy and to assess it.

## What software factories contribute

These are descriptions of working systems and specifications. They show ways to organize work. They do not measure how much a plan raises a particular model's resolve rate.

| Source | Practice | What a planning skill can supply |
| --- | --- | --- |
| [StrongDM Software Factory](https://factory.strongdm.ai/) and [Attractor](https://github.com/strongdm/attractor) | StrongDM keeps some user scenarios outside the implementation workspace. Attractor separates the workflow, agent loop and model client into distinct specifications. | Name the interface the worker consumes. Give the worker public examples. Reserve fresh variations of the same promises for acceptance. |
| [Stripe Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) | Fixed steps run linters and other commands. An agent gets a limited opportunity to address CI feedback. | Specify the exact checks, the useful failure output and when another attempt needs a new decision. |
| [OpenAI Performance Factory](https://openai.com/index/how-openai-performance-factory-keeps-chatgpt-fast/) | Tasks retain findings across sessions. A dispatcher assigns ready work. A separate reviewer tries to disprove a diagnosis. | State the evidence that releases a dependency and the observation that would overturn a decision. |
| [Anthropic's long-running application harness](https://www.anthropic.com/research/harness-design-long-running-apps) | A generator and evaluator agree on behaviors, then the evaluator exercises the running application. The team had to calibrate the evaluator against human judgments. | Describe the user's observable result and supply an example of a convincing but incorrect implementation. |

## What already exists

[Aider's architect and editor](https://aider.chat/2024/09/26/architect.html) separate designing a change from expressing the edits. [Superpowers](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) already combines fresh workers, model guidance and review. [GitHub Spec Kit](https://github.com/github/spec-kit/blob/main/templates/tasks-template.md) identifies tasks that can proceed in parallel. [Symphony](https://github.com/openai/symphony/blob/main/SPEC.md) describes the runtime that assigns and retries work.

The [local trial](TRIAL.md) examined a small agent loop with a fixed public contract. [All twelve implementations passed](RESULTS.md). All three Luna workers who received the example checked both sides of the turn limit. The effect of planning from an open product request remains unknown.
