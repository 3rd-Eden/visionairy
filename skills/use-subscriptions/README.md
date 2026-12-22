# Use Subscriptions

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![A weekly plan with 35% left and one day to go has more to spare than one with 70% left and six days to go.](assets/use-subscriptions.png)

I’ve already paid for the subscription. How much work can I give another agent before the allowance resets?

**In progress.** [Try the skill](https://github.com/3rd-Eden/visionairy#try-a-skill-in-progress) and check the quota report against your provider’s usage screen. If the numbers disagree, [tell us](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#give-feedback-on-a-skill) which allowance and reset time you saw. Leave account details out.

[Use Subscriptions](SKILL.md) compares remaining quota with time until reset, chooses a covered model and sends it one assignment. Several workers can run at once if their edits stay in separate files. The agent that assigned the work checks the result.

When the project routes independent work to this skill, you can ask for the work directly. The coordinator checks spare capacity before choosing a worker. It keeps commands and verification local. Say “do this yourself” to keep the whole task local.

## Try it

> While I check what archive.get(id) returns, use a subscription to find every caller of our wrapper. Report the file, line and what each caller expects when the record is missing. Leave the files alone.

That gives [Build or Reuse](../build-or-reuse/README.md) the other half of the decision. Can every caller use the dependency directly? For a second opinion on the decision itself, use [Adversarial](../adversarial/README.md).

Check what you can share before you send a task. Ask how much quota is left to check usage without launching a worker.

If you still need to decide which changes can run together, [Planning Agent Work](../planning-agent-work/README.md) gives each worker a handoff and identifies shared files. [Executing Agent Work](../executing-agent-work/README.md) checks capacity again when it assigns the work and keeps track of the result.

## Setup

Use Node.js 22.18 or later and npm on macOS or Linux. Schmear 0.9.1 does not support native Windows. Sign in to Grok Build or GitHub Copilot CLI. The skill uses each CLI's current account. It does not need a separate model API key.

From the skill directory, install the script dependencies. Repeat this step when upgrading from the acpx version. The Copilot SDK uses the installed CLI, so you can omit the bundled runtimes.

```sh
npm install --prefix scripts --omit=optional --ignore-scripts --no-package-lock
```

## Commands

Run these examples from the project root. Change the path if you installed the skill elsewhere.

```sh
script=.agents/skills/use-subscriptions/scripts/subscription.mjs
node "$script" status
node "$script" models
node "$script" select --reserve 10
node "$script" models --route cursor
node "$script" run --optional <<'TASK'
Find all callers of parseHeader. Report which callers depend on empty values.
TASK
node "$script" run --write test/header.test.js <<'TASK'
Read src/header.js. Add regression tests for empty and missing values.
Edit only test/header.test.js. Report the cases you added.
TASK
```

| Command | Result |
| --- | --- |
| `status` | Remaining percentages, reset times, pace, exclusions and preferred model |
| `models` | Status with the covered candidates for each account |
| `select` | One route and model, or reasons to keep the work local |
| `run` | Fresh selection, ACP configuration check, second quota check and one worker reply |

Only `run` sends a prompt. It reads the assignment from standard input. All commands print JSON on success. Exit 1 means selection found no eligible model. Exit 2 indicates invalid input or a failed operation. A failed worker can leave partial edits. Check its output before continuing locally.

- Use `--reserve N` to override `SUBSCRIPTION_RESERVE`. The default is 5 percent. The range is 0 through 100. At or below the reserve, the script skips the pool. Zero still excludes exhausted pools.
- Use `--route grok-build`, `--route cursor` or `--route copilot` to restrict the account route. Use `--model ID` to require an exact candidate. A restriction cannot add coverage.
- Use `--optional` for extra work that can stay local when every eligible plan is behind pace.
- Repeat `--write FILE` for each output. Give paths to files in the workspace with existing parent directories. Leave it out for research.

## How the editor chooses

The script subtracts the fraction of time left in the current period from the fraction of the spendable allowance left. It selects the highest result. For example, a plan with 35% left and one day before a weekly reset can beat a plan with 70% left and six days before reset. This comparison does not assume that one Copilot credit buys the same work as one percent of Grok usage.

```text
spare = (remaining percent - reserve) / (100 - reserve) - time left / period length
```

A negative result means the plan is behind pace. The script prefers the newest eligible Grok version on the selected plan. Otherwise it uses the first eligible catalog entry. It checks the exact model again in the ACP session. Unknown or stale quota, exhausted pools, unsupported plans, Auto and Fast are ineligible.

## Provider evidence

See the [provider catalog](references/providers.md) for subscription benefits, free models, quota checks and restrictions on unattended work. It also lists possible integrations beyond the three routes below.

- **Grok Build** uses `grok usage --json` and the [agent-models](https://www.npmjs.com/package/agent-models) catalog. A catalog entry alone cannot establish plan coverage. For weekly Plus, Premium, Super and Ultra plans, intersect the current catalog with the [documented included models](https://docs.grok.com/build/agents-window/models-and-pricing). Update the coverage set in [provider.mjs](scripts/provider.mjs) when coverage changes. The worker must confirm the selected ID and disable Fast. If the speed control is absent, only [Grok 4.7 on Plus](https://docs.grok.com/build/agents-window/help/models-and-usage/grok-4-7) qualifies because that plan fixes the model at standard speed.
- **Cursor** can share the Grok pool. The default comparison counts this pool once through Grok Build. Use `--route cursor` to request the Cursor adapter. It requires both CLIs, matching personal account IDs, no team memberships and an explicit standard-speed ACP model ID. A Cursor-only installation cannot verify remaining usage through this implementation.
- **GitHub Copilot** uses the [SDK quota and catalog methods](https://docs.github.com/en/copilot/how-tos/copilot-sdk/features/usage-and-billing) through the local CLI. It reads the monthly premium interaction pool, including credit-based billing. It excludes custom providers, disabled models and entries without applicable billing data. Unlimited chat and completion counters cannot establish a coding budget. Session rate limits can still block a request.

Use the [Grok spending controls](https://docs.grok.com/x-subscription/usage-limits) or the corresponding provider controls to limit charges. The reserve controls when work can start. It cannot stop a running job at the threshold. Concurrent jobs can see the same balance. The skill does not change billing settings.

[Schmear](https://github.com/kevin1chun/schmear/tree/v0.9.1) starts and stops the ACP worker. The skill uses its session callback to confirm the model, disable Fast and check quota again before sending the prompt. It needs no separate Schmear setup or MCP server. The Copilot CLI starts through the same callback with its own command arguments.

The skill approves read and search requests and checks every reported edit path against the assignment. It rejects other permission requests. The adapter can have native tools that do not request ACP permission. Use a trusted workspace and check the diff. The provider can retain its own session history.

See [evaluation](evals/README.md) for the tests and results. The [Schmear and CodexBar comparison](evals/reuse.md) explains which checks each tool can replace.

## Provider sources for maintainers

<details>
<summary>Open the provider catalog and source links</summary>


Check the linked plan, terms and usage documentation before changing an integration. Record the review date and regional scope when an offer changes. Keep an expired route in the closing section if older guidance still recommends it. Do not copy a promotional price or model list into the [provider checks](scripts/provider.mjs) without a current coverage test.

The NVIDIA example used `POST https://integrate.api.nvidia.com/v1/chat/completions` for Nemotron 3.5 Super VL.

### [NVIDIA](references/providers.md#nvidia)

- **NVIDIA API Catalog · NIM** — [build.nvidia.com](https://build.nvidia.com/) · [API trial terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf) · [Nemotron playground notice](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b/playground) · [NVIDIA removed the old credit counter](https://forums.developer.nvidia.com/t/cannot-find-the-amount-of-credits-left-on-nim-api/337051) · [NIM FAQ](https://docs.api.nvidia.com/nim/docs/product) · [Model catalog](https://build.nvidia.com/explore/discover) · [Nemotron example](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b/apireference) · [Rate limit errors](https://docs.nvidia.com/rag/latest/troubleshooting.html)
- **NVIDIA Developer Program · self-hosted NIM** — [NIM rights and evaluation](https://docs.api.nvidia.com/nim/docs/product)
- **NVIDIA Inception** — [Program benefits](https://www.nvidia.com/en-us/startups/)

### [Metered plans](references/providers.md#metered-plans)

- **GitHub Copilot** — [Plans](https://docs.github.com/en/copilot/get-started/plans) · [Quota SDK](https://docs.github.com/en/copilot/how-tos/copilot-sdk/features/usage-and-billing)
- **Grok Build · X Subscription** — [Usage limits](https://docs.grok.com/build/agents-window/help/models-and-usage/usage-limits) · [Model prices](https://docs.grok.com/build/agents-window/models-and-pricing) · [X subscription](https://docs.grok.com/x-subscription/overview)
- **Kiro** — [Plans](https://kiro.dev/pricing/) · [Usage command](https://kiro.dev/docs/cli/reference/slash-commands/) · [CLI](https://kiro.dev/docs/cli/reference/cli-commands/)
- **MiniMax M Plan · Token Plan** — [Plan and remaining quota](https://platform.minimax.io/subscribe/coding-plan)
- **OpenAI Codex · ChatGPT** — [Plan coverage](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) · [App server](https://learn.chatgpt.com/docs/app-server)
- **OpenCode Go · Go Plus · Go Teams** — [Go plans and API](https://opencode.ai/docs/console/go)
- **Poe subscription** — [API access](https://creator.poe.com/docs/external-applications/openai-compatible-api) · [Balance endpoint](https://creator.poe.com/api-reference/getCurrentBalance) · [API restrictions](https://creator.poe.com/docs/external-applications/external-application-guide)
- **Puter.js** — [Limits and usage API](https://docs.puter.com/rate-limits-and-quotas/) · [User billing](https://docs.puter.com/user-pays-model/) · [Usage method](https://docs.puter.com/Auth/getMonthlyUsage/)
- **Synthetic** — [Quota endpoint](https://dev.synthetic.new/docs/synthetic/quotas) · [Current limits](https://synthetic.new/rate-limits) · [API documentation](https://dev.synthetic.new/) · [Older offer](https://synthetic.new/landing/quality)

### [Bundled credits](references/providers.md#bundled-credits)

- **Amazon Q Developer Pro** — [Migration guide](https://kiro.dev/docs/cli/migrating-from-q/) · [AWS FAQ](https://aws.amazon.com/q/developer/faqs/)
- **Amp paid tiers** — [Current pricing](https://ampcode.com/docs/pricing) · [CLI execution](https://ampcode.com/docs/cli/execute-mode) · [Historical free offer](https://ampcode.com/news/amp-free-is-ad-free)
- **Augment Code Standard · Business** — [Pricing](https://www.augmentcode.com/pricing)
- **ChatGPT Pro · Business API grant** — [Eligibility and claim](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions) · [API grant rules](https://developers.openai.com/api/docs/guides/chatgpt-api-credits)
- **Claude Max · Ultra · Team API grant** — [API credit rules](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers) · [Client terms](https://code.claude.com/docs/en/legal-and-compliance) · [Gateway billing](https://vercel.com/i/claude-api-credits-ai-gateway)
- **GitLab Premium · Ultimate** — [Plan comparison](https://about.gitlab.com/pricing/) · [Credit rules](https://docs.gitlab.com/subscriptions/gitlab_credits/) · [Duo CLI](https://docs.gitlab.com/user/gitlab_duo_cli/use/)
- **Google AI Pro · Ultra developer benefits** — [Benefit FAQ](https://developers.google.com/profile/help/benefits) · [Plans](https://developers.google.com/program/plans-and-pricing)
- **Hugging Face PRO · Team · Enterprise** — [Inference pricing](https://huggingface.co/docs/inference-providers/pricing)
- **JetBrains All Products Pack · dotUltimate** — [License benefits](https://sales.jetbrains.com/hc/en-gb/articles/16544922728466-Is-JetBrains-AI-subscription-included-in-All-Products-Pack-or-dotUltimate) · [Junie ACP](https://junie.jetbrains.com/docs/junie-cli-acp.html) · [CLI usage](https://junie.jetbrains.com/docs/junie-cli-usage.html)
- **Kilo Pass** — [Pass tiers](https://kilo.ai/pricing/kilo-pass/) · [Usage and billing](https://kilo.ai/docs/gateway/usage-and-billing)
- **Mistral Pro · Team API allowance** — [Subscriptions](https://docs.mistral.ai/admin/billing-usage/subscriptions) · [Usage limits](https://docs.mistral.ai/admin/billing-usage/usage-limits/)
- **Visual Studio · Azure Dev/Test** — [Eligibility and Azure OpenAI](https://learn.microsoft.com/en-us/visualstudio/subscriptions/vs-azure-eligibility) · [Usage restrictions](https://learn.microsoft.com/en-us/visualstudio/subscriptions/faq/subscriber/azure)
- **Warp Build · paid agent plans** — [Pricing](https://www.warp.dev/pricing)

### [Free and recurring](references/providers.md#free-and-recurring)

- **Charm Hyper · Crush** — [Models](https://hyper.charm.land/models) · [Billing](https://console.charm.land/docs/plans-billing.html)
- **Cloudflare Workers AI** — [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- **Docker Gordon** — [Usage limits](https://docs.docker.com/ai/gordon/usage-limits/) · [Plan changes](https://docs.docker.com/ai/gordon/faq/)
- **Google Antigravity** — [Plans](https://antigravity.google/docs/plans/) · [Headless CLI](https://antigravity.google/docs/cli/headless/) · [Usage view](https://antigravity.google/docs/cli/commands/usage/)
- **Google Gemini Developer API** — [Pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Terms](https://ai.google.dev/gemini-api/terms) · [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- **GroqCloud** — [Model limits and headers](https://console.groq.com/docs/rate-limits)
- **Hugging Face ZeroGPU Spaces** — [Spaces API and quotas](https://huggingface.co/docs/hub/spaces-api-endpoints) · [ZeroGPU](https://huggingface.co/docs/hub/main/spaces-zerogpu)
- **IBM watsonx.ai Runtime Lite** — [Runtime plans](https://www.ibm.com/docs/en/watsonx/saas?topic=cloud-watsonxai-runtime-plans)
- **JetBrains Junie Lite · AI Free** — [Junie Lite](https://junie.jetbrains.com/) · [ACP support](https://junie.jetbrains.com/docs/junie-cli-acp.html) · [AI licenses](https://www.jetbrains.com/help/ai-assistant/licensing-and-subscriptions.html)
- **Kilo Gateway** — [Usage and billing](https://kilo.ai/docs/gateway/usage-and-billing) · [Free configuration](https://kilo.ai/docs/getting-started/using-kilo-for-free) · [Models](https://kilo.ai/docs/gateway/models-and-providers)
- **LLM7.io** — [Provider limits](https://llm7.io/compare/gpt-5-4--vs--mistral-small-24b-instruct-2501/)
- **Mistral Vibe Code** — [Usage limits](https://docs.mistral.ai/admin/billing-usage/usage-limits) · [Vibe CLI](https://docs.mistral.ai/vibe/code/cli) · [API limits](https://help.mistral.ai/en/articles/698531-why-am-i-hitting-api-rate-limits-and-how-do-i-increase-them)
- **Netlify AI Gateway** — [Credit rates](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/) · [Gateway requirements](https://docs.netlify.com/build/ai-gateway/overview/)
- **Ollama Cloud** — [Plans](https://www.ollama.com/pricing)
- **OpenRouter free variants** — [Free models](https://openrouter.ai/collections/free-models/) · [Pricing](https://openrouter.ai/pricing)
- **Routeway** — [Plan comparison](https://routeway.ai/)
- **SiliconFlow China** — [Limits and upgrades](https://api-docs.siliconflow.cn/docs/userguide/faqs/rate-limit-and-upgradation)
- **Vercel AI Gateway** — [Pricing](https://vercel.com/docs/ai-gateway/pricing) · [Eligible models](https://vercel.com/ai-gateway/models?features=free)
- **Z.ai Flash API** — [Price list](https://docs.z.ai/guides/overview/pricing)

### [Promotional access](references/providers.md#promotional-access)

- **Cline free models** — [Model selection](https://docs.cline.bot/core-workflows/task-management) · [Pricing](https://cline.bot/pricing)
- **CodeBuddy** — [Pricing](https://www.codebuddy.ai/docs/ide/Account/pricing)
- **OpenAI API data sharing program** — [Sharing and eligibility](https://help.openai.com/en/articles/10306912-sharing-feedback-evaluation-and-fine-tuning-data-and-api-inputs-and-outputs-with-openai)
- **OpenCode Zen / Console free models** — [Catalog and privacy](https://opencode.ai/docs/console/models) · [API restrictions](https://opencode.ai/docs/console/api/inference) · [Zen](https://opencode.ai/docs/zen)
- **Pollinations** — [API and account permissions](https://gen.pollinations.ai/)

### [More coding plans](references/providers.md#more-coding-plans)

- **Baidu Qianfan Token Plan · China** — [Token Plan](https://cloud.baidu.com/product/codingplan.html)
- **BytePlus ModelArk Coding Plan** — [Personal plan](https://console.byteplus.com/ark/region%3Aap-southeast-1/docs/coding-plan-personal-plan-overview)
- **Chutes Plus · Pro** — [Pricing](https://www.chutes.ai/pricing)
- **Claude Code · native subscription** — [Client terms](https://code.claude.com/docs/en/legal-and-compliance) · [Hosted agent](https://code.claude.com/docs/en/claude-code-on-the-web)
- **ClinePass** — [ClinePass](https://cline.bot/product-hunt) · [Pricing](https://cline.bot/pricing)
- **Command Code Go · GOAT · Pro · Max** — [Usage limits](https://commandcode.ai/docs/resources/usage-limits)
- **Cursor / Grok Build · legacy plans** — [Legacy plans](https://docs.grok.com/build/agents-window/account/pricing/legacy-cursor-plans)
- **Factory Droid** — [Pricing](https://factory.ai/pricing)
- **Fireworks Nexus Pro · Team** — [Nexus pricing](https://fireworks.ai/pricing) · [Budget controls](https://fireworks.ai/product/nexus)
- **LM Studio Bionic+ and Pro** — [Plans](https://lmstudio.ai/pricing) · [Credits and usage](https://lmstudio.ai/docs/bionic/accounts-plans-and-billing/credits-and-usage)
- **Meta Muse Code** — [Subscription rules](https://dev.meta.ai/docs/muse-code/subscriptions)
- **NanoGPT Pro** — [Subscription API and limits](https://nano-gpt.com/support)
- **Nous Portal · Hermes Agent** — [Portal](https://portal.nousresearch.com/) · [Hermes Agent](https://hermes-agent.nousresearch.com/open-source-ai-agent)
- **Qoder** — [Pricing](https://docs.qoder.com/account/pricing) · [CLI usage](https://docs.qoder.com/cli/usage)
- **Qwen Plus · Pro** — [Sign-in methods](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/) · [Terms](https://qwenlm.github.io/qwen-code-docs/en/users/support/tos-privacy/)
- **StepFun Step Plan · China** — [Step Plan](https://platform.stepfun.com/step-plan)
- **Volcengine Ark Coding Plan · China** — [Personal plan](https://docs.volcengine.com/docs/ark/coding-plan-personal-plan-overview?lang=zh)
- **Xiaomi MiMo Token Plan** — [MiMo platform](https://platform.xiaomimimo.com/)
- **Z.ai GLM Coding Plan** — [Plan FAQ](https://docs.z.ai/devpack/faq) · [Client setup](https://zcode.z.ai/en/docs/configuration)
- **ZenMux Builder** — [Plan guide](https://zenmux.ai/docs/guide/subscription.html)

### [Project grants](references/providers.md#project-grants)

- **Atlas Cloud Open Source Program** — [Sponsorship requirements](https://www.atlascloud.ai/docs/oss-program)
- **AWS Activate** — [Program tiers](https://aws.amazon.com/startups/credits/) · [Conditions](https://aws.amazon.com/activate/terms/)
- **Claude for Startups** — [Eligibility and exclusions](https://claude.com/programs/startups)
- **Google for Startups Cloud Program** — [Program tiers](https://cloud.google.com/startup)
- **Kilo Open Source Sponsorship** — [Benefits](https://kilo.ai/oss) · [Conditions](https://kilo.ai/oss/terms)
- **Microsoft for Startups** — [Eligibility](https://learn.microsoft.com/en-us/azure/signups/startup-help) · [Foundry coverage](https://learn.microsoft.com/en-us/startups/benefits/use-azure-credits)
- **OpenAI for Startups** — [Startup FAQ](https://openai.com/startups) · [Partner program](https://openai.com/form/vc-partnerships-application/)
- **Vercel Open Source Program** — [Eligibility and exclusions](https://vercel.com/open-source-program)

### [Grants and trials](references/providers.md#grants-and-trials)

- **Alibaba Cloud Model Studio · Singapore** — [Quota validity](https://www.alibabacloud.com/help/en/model-studio/new-free-quota-validity-adjustment)
- **Anthropic · Claude for Open Source** — [Eligibility and application](https://claude.com/contact-sales/claude-for-oss)
- **AWS Free Tier** — [Free tier](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html) · [FAQ](https://aws.amazon.com/free/free-tier-faqs/)
- **Cerebras Inference** — [Trial limits](https://inference-docs.cerebras.ai/support/rate-limits)
- **Cohere trial key** — [Trial limits](https://docs.cohere.com/v2/docs/rate-limits)
- **GitHub Copilot · maintainers and education** — [Eligibility](https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/enable-copilot/set-up-for-teachers-and-os-maintainers) · [Plan comparison](https://docs.github.com/en/copilot/get-started/plans) · [Student activation](https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/enable-copilot/set-up-for-students) · [Student model restrictions](https://education.github.com/pack)
- **GitLab Ultimate trial** — [Trial conditions](https://docs.gitlab.com/subscriptions/free_trials/)
- **Google Cloud Gemini express mode** — [Express mode](https://docs.cloud.google.com/gemini/platform/models/start/express-mode/overview)
- **Microsoft Azure for Students** — [Student benefits](https://azure.microsoft.com/en-us/resources/students)
- **Nebius Builders** — [Builder benefits](https://dev.nebius.com/builders)
- **OpenAI · Codex for Open Source** — [Program application](https://developers.openai.com/community/codex-for-oss)
- **Sber GigaChat Freemium · Russia** — [Individual plans](https://developers.sber.ru/docs/ru/gigachat/tariffs/individual-tariffs)
- **Scaleway Generative APIs** — [Trial and prices](https://www.scaleway.com/en/generative-apis/)
- **Zencoder** — [Plans and trial](https://zencoder.ai/pricing)

### [Interactive only](references/providers.md#interactive-only)

- **Alibaba Cloud Model Studio / QwenCloud Token Plan** — [Usage restrictions](https://www.alibabacloud.com/help/en/model-studio/token-plan-permissions-and-usage) · [Qwen setup](https://qwenlm.github.io/qwen-code-docs/en/users/configuration/auth/)
- **Featherless Chat** — [Plan comparison](https://featherless.ai/pricing)
- **Kimi Code membership** — [Acceptable use](https://www.kimi.com/en/help/kimi-code/community-guidelines) · [Membership limits](https://www.kimi.com/code/docs/en/kimi-code/membership)
- **Tencent Cloud TokenHub Coding Plan · China** — [Plan restrictions](https://cloud.tencent.com/document/product/1823/130092)

### [Host and workspace plans](references/providers.md#host-and-workspace-plans)

- **BLACKBOX AI** — [Enterprise access](https://docs.blackbox.ai/enterprise/introduction) · [CLI](https://www.blackbox.ai/cli)
- **Bolt.new** — [Pricing](https://bolt.new/pricing)
- **Codebuff** — [Pricing](https://www.codebuff.com/pricing)
- **Devin · Windsurf** — [Billing](https://docs.devin.ai/admin/billing) · [Windsurf account](https://windsurf.com/account/upgrade-prompt)
- **Lovable** — [Pricing](https://lovable.dev/pricing)
- **Modal Starter** — [Compute credits](https://modal.com/pricing) · [Model API exclusions](https://modal.com/docs/guide/model-api-pricing)
- **Perplexity Enterprise Pro · Max** — [Enterprise billing](https://www.perplexity.ai/help-center/en/articles/10352986-enterprise-pricing-and-billing-frequently-asked-questions) · [Plan comparison](https://www.perplexity.ai/help-center/en/articles/11187416-which-perplexity-subscription-plan-is-right-for-you)
- **Replit Starter · paid workspaces** — [Starter allowance](https://replit.com/discover/replit-vs-v0) · [Pricing](https://replit.com/pricing)
- **Tabnine** — [Pricing](https://www.tabnine.com/pricing/) · [Admin console](https://docs.tabnine.com/main/getting-started/tabnine-agent/admin-console)
- **TRAE** — [Pricing](https://www.trae.ai/pricing)
- **Vercel v0** — [Plan comparison](https://v0.app/pricing) · [Billing rules](https://v0.app/docs/pricing)
- **Zed Pro · Student** — [Plans](https://zed.dev/docs/account/plans-and-pricing) · [External agents](https://zed.dev/docs/ai/external-agents)

### [Research tools](references/providers.md#research-tools)

- **Brave Search** — [API pricing](https://api-dashboard.search.brave.com/documentation/pricing)
- **Exa** — [Plans and grants](https://exa.ai/pricing/) · [MCP access](https://exa.ai/mcp)
- **Firecrawl** — [Pricing](https://www.firecrawl.dev/pricing) · [Credit endpoint](https://docs.firecrawl.dev/api-reference/endpoint/credit-usage)
- **Parallel** — [Pricing](https://parallel.ai/pricing) · [Tool access](https://parallel.ai/mcp)
- **Tavily** — [Plans](https://www.tavily.com/pricing) · [Usage API](https://docs.tavily.com/documentation/api-reference/endpoint/usage)
- **You.com** — [Search and free MCP](https://about.you.com/product/web-search-api) · [Pricing](https://about.you.com/pricing)

### [Check before use](references/providers.md#check-before-use)

- **Cerebras Code** — [Launch terms](https://www.cerebras.ai/blog/introducing-cerebras-code) · [Integrations](https://inference-docs.cerebras.ai/resources/cerebras-code)
- **Cloudflare AI Gateway and startup credits** — [Unified Billing](https://developers.cloudflare.com/ai-gateway/features/unified-billing/) · [Shared balances](https://developers.cloudflare.com/changelog/post/2026-08-07-workers-ai-unified-billing/) · [Startup exclusions](https://www.cloudflare.com/startups/)
- **DigitalOcean Gradient** — [Inference overview](https://docs.digitalocean.com/products/inference/how-to/si-overview/) · [Balance rules](https://docs.digitalocean.com/products/inference/how-to/manage-serverless-inference-prepayment/)
- **GitLab for Open Source and Education** — [Community programs](https://docs.gitlab.com/subscriptions/community_programs/)
- **ModelScope API-Inference · China** — [Community guide](https://www.modelscope.cn/headlines/article/436665)
- **SambaNova Cloud** — [Launch announcement](https://sambanova.ai/blog/sambanova-cloud-developer-tier-is-live) · [Editor integration](https://docs.sambanova.ai/docs/en/integrations/vscode)

### [Retired or closing](references/providers.md#retired-or-closing)

- **Gemini CLI · consumer Google login** — [Consumer deprecation](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals)
- **GitHub Models** — [Retirement notice](https://docs.github.com/en/github-models) · [Migration guidance](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/how-to/quickstart-github-models?view=foundry-classic)
- **Google Jules** — [Shutdown dates](https://jules.google/docs/changelog/2026-10-29)
- **Sourcegraph Cody** — [End of life](https://sourcegraph.com/blog/sunsetting-cody-future-of-code-intelligence)

</details>

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
