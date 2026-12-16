# AI subscriptions and free inference for coding agents

Reviewed on 12 December 2026 for `use-subscriptions`.

This catalog covers 123 plans, programs and access routes across providers and regions. One provider can have several entries. Some entries explain why a service cannot supply capacity. Prices are in US dollars unless stated otherwise. The review used public documentation and provider terms. Individual accounts and model calls were outside its scope.

**Current support.** The [script](../scripts/subscription.mjs) supports Grok Build, Cursor with a matching Grok account, and GitHub Copilot. All other entries are research for potential integrations. No installation or subscription is assumed.

## Find a plan

| Section | Entries | What to check |
| --- | ---: | --- |
| [NVIDIA](#nvidia) | 3 | Hosted trials, self-hosted NIM and startup credits have different terms. |
| [Metered plans](#metered-plans) | 9 | These services publish a usage query. Check whether it separates purchased credits and reports a reset date. |
| [Bundled credits](#bundled-credits) | 13 | Check existing subscriptions and licenses for benefits that require activation. |
| [Free and recurring](#free-and-recurring) | 19 | These accounts offer a free tier or free models. Verify current models, data handling and limits. |
| [Promotional access](#promotional-access) | 5 | These offers can change without a fixed renewal date. Check each model before use. |
| [More coding plans](#more-coding-plans) | 20 | Check client support, billing and permission for unattended work before adding a route. |
| [Project grants](#project-grants) | 8 | These awards depend on the project or business. Use them only for the approved purpose. |
| [Grants and trials](#grants-and-trials) | 14 | Check eligibility, expiry, usage limits and conversion to paid service. |
| [Interactive only](#interactive-only) | 4 | Exclude these plans from unattended work even if the client accepts the credentials. |
| [Host and workspace plans](#host-and-workspace-plans) | 12 | These benefits apply in a specific product or environment. Check whether another client can use them. |
| [Research tools](#research-tools) | 6 | Search, extraction and research can support a coding job. Track each tool budget separately from model usage. |
| [Check before use](#check-before-use) | 6 | These leads have uncertain availability, historical offers, mixed funding or explicit exclusions. |
| [Retired or closing](#retired-or-closing) | 4 | Exclude these routes from new work. Keep the retirement dates for comparison with older recommendations. |

## How to evaluate a route

1. **Identify the account and plan.** Use `agent-models` discovery for candidates. Keep the provider checks in this skill. Match the account, region, supported client and exact model to the plan. A model list alone cannot confirm coverage.
2. **Check the assignment.** Confirm that the provider permits unattended use and the repository permits this provider to process the files. Check retention, model training and geographic restrictions. Never enable data sharing or accept new billing terms to get a free allowance.
3. **Check every charge.** Require standard speed and a fixed model. Exclude Auto, Fast mode, paid fallback and additional purchases. Check helper models, tools and retries. The word *Flash* in a model name does not select Fast mode.
4. **Read the balance before sending a prompt.** Record the account, shared pool, unit, limit, amount left, reset time and time of observation for each window. A dashboard entry indicates a place to check manually. A rate limit measures throughput. Neither establishes an automatic balance check. Treat missing or stale data as unknown.
5. **Compare eligible pools once.** Use the configured reserve (default 5%). Subtract the fraction of time left in the period from the fraction of spendable quota left. Prefer the highest score. For a provider with several windows, use the lowest score across them. Reject the route if any window is at or below reserve. Concurrent jobs can see the same balance. A reserve cannot stop a job already in progress.
6. **Keep the work local if a check fails.** A trial, application, account sign-in or positive cash balance alone cannot authorize delegation. Recheck the selected model and quota before work starts.

### Where to start

| Need | First checks |
| --- | --- |
| Discover covered models and read all reset times | OpenCode Go exposes a plan model list and three usage windows. |
| Read quota without a test request | Synthetic exempts its quota query from the request allowance. |
| Find unused API grants | Check ChatGPT, Claude, Google AI and Mistral separately from each native agent. |
| Use free models inside an editor | Compare OpenCode, Kilo and OpenRouter. Check the client, exact model and data policy. |
| Find maintainer benefits | Check Codex, Claude, Copilot, Kilo and Atlas Cloud. |

## NVIDIA

### NVIDIA API Catalog · NIM

**API** · Trial only

NVIDIA Developer Program members can prototype with free hosted endpoints in the NVIDIA API Catalog. For example, Nemotron 3.5 Super VL used `POST /v1/chat/completions`. Treat the endpoint and license as model-specific.

The API trial terms prohibit production use of the service **and its generated output**. Keep confidential code, personal data and secrets out of trial requests. Use public or synthetic test cases. Exclude this route from production patches. The Nemotron playground notice states that NVIDIA records inputs and outputs for the trial and product improvement.

NVIDIA removed the old credit counter. The rate depends on the model and can change with demand. Check the account menu on the catalog site. HTTP 429 indicates throttling. The reviewed documentation gives no account query for remaining free requests and a reset time across these models. Leave those fields unknown. A working key or a successful sample request cannot prove that the next assignment fits.

### NVIDIA Developer Program · self-hosted NIM

**Compute** · License check

Members can download NIM microservices for research, development and experiments on up to 16 GPUs while they have membership. Supply your own GPU capacity. Check the container and model licenses. NVIDIA documents a separate AI Enterprise license for production and a 90-day evaluation option.

### NVIDIA Inception

**Compute** · Application

Eligible AI startups can apply for cloud credits from NVIDIA and partners. Check the award, eligible services, expiry and cloud account. Membership alone gives no fixed number of hosted NIM requests.

## Metered plans

### GitHub Copilot

**Agent** · Quota API

Free, Student, Pro, Pro+, Max and organization plans include the CLI. Credits and model access vary by plan. Free has Auto only. Use the SDK methods `account.getQuota` and `models.list`. Check the coding budget and rate limits. Exclude accounts that require Auto. A second editor does not add a new allowance.

### Grok Build · X Subscription

**Agent** · Quota CLI

Plus, Premium, Super and Ultra share weekly first-party capacity across eligible Grok products. Third-party models cost extra. Read `grok usage --json` on supported clients. Match the weekly plan with covered models and force standard speed. Count a matching Cursor account once. The Cursor route requires both CLIs, matching personal IDs, no team memberships and an explicit standard-speed model in the agent session.

### Kiro

**Agent** · Quota CLI

Free 50 credits per month. Pro 1,000, Pro+ 2,000, Pro Max 5,000 and Power 10,000. Team plans have separate pooling rules. Kiro CLI 3.1+ documents a noninteractive `/usage` breakdown. Check sign-in support for the tier and deactivate add-on spending. Model and task choice affect credit cost.

### MiniMax M Plan · Token Plan

**API + agent** · Quota API

A dedicated subscription key works across supported coding tools. Available tiers and benefits vary by market. Run `mmx quota` or check `/v1/token_plan/remains`. A subscription key can spend additional credit packs when the plan runs out. Keep that capacity separate.

### OpenAI Codex · ChatGPT

**Agent** · Quota API

Free and Go include Codex. Higher individual and workspace plans have different limits. Use the actual signed-in plan. Read `account/rateLimits/read` on the Codex app server. Check every applicable window and credit setting. A second client on the same account can draw from the same pool.

### OpenCode Go · Go Plus · Go Teams

**API + agent** · Quota API

Go $10 and Plus $40 per month. Teams $20 per member. One shared allowance across models, 20% per 5 hours and 50% per week, plus the monthly ceiling. `GET /inference/go/v1/usage` reports status, percent used and reset time for all three windows. Use `/inference/go/v1/models` and a stable conversation ID. Turn off Extra Usage.

### Poe subscription

**API** · Mixed balance

Points cover eligible bots and models through an OpenAI-compatible API. Paid models require a subscription or add-on points. `GET /usage/current_balance` combines subscription and purchased points. The combined figure cannot prove included capacity. Restrict calls to trusted model bots and isolate add-ons.

### Puter.js

**API** · Quota API

Free and paid plans have monthly account credit shared across AI and other services. Free accounts can access models through `puter.ai.*`. Check `puter.auth.getMonthlyUsage()` for current spend and remaining allowance. OpenAI and Anthropic compatibility endpoints require a paid plan. Separate any purchased credit and obtain user authorization.

### Synthetic

**API** · Quota API

Update on 13 December 2026. Current plans restore 2% of the weekly credit limit every 202 minutes. The next increase restores only part of the balance. Do not use that timestamp as a full reset. Check `GET /v2/quotas` for the current plan. The query consumes no quota. Check the model's credit rate and whether extra usage can incur API charges.

## Bundled credits

### Amazon Q Developer Pro

**Agent** · Account check

Q Developer Pro can fund Kiro CLI and IDE activity under its own metering. AWS describes 10,000 agentic inference calls per month. Detect Q authentication before treating Kiro as a second subscription. Several inference calls can contribute to one user task.

### Amp paid tiers

**Agent** · Mixed balance

The $20 individual tier includes $20 per month in agent usage. Higher tiers and shared billing are available. CLI execute mode is documented. Linked ChatGPT or Claude subscriptions keep their own budgets. The current Hobby table lists metered inference, so exclude the historical daily free grant.

### Augment Code Standard · Business

**Agent** · Mixed balance

Standard includes $20 and Business $100 in monthly usage, shared across the team. CLI access is included. Context retrieval and compute can spend the same budget as model calls. Check team top-ups and permissions.

### ChatGPT Pro · Business API grant

**API** · Dashboard

Eligible Pro tiers include $100, $200 or $500 per full month. Business contributes $20 per Standard seat or $100 per Premium seat up to $500 per month equivalent. Claim after seven paid days and link one API organization. The first grant is prorated. It covers eligible API agents. It excludes Codex via API keys. Check grant expiry and purchased funds separately.

### Claude Max · Ultra · Team API grant

**API** · Dashboard

Max $100 and Ultra $200 per month. Team contributes $20 per Standard seat and $100 per Premium seat, capped at $500 per month. Eligible subscribers must claim credits for a linked Claude Console organization. Credits expire each cycle. Use an organization API key for supported API and Agent SDK calls. Pro is excluded. Vercel AI Gateway can use this grant through a linked key. It requires purchased gateway credits. Count the Claude grant once.

### GitLab Premium · Ultimate

**Agent** · Dashboard

Promotional monthly allocation of 8 or 16 GitLab credits per user. Eligible subscriptions effective before 19 November 2026 get 12 or 24 until year end. Personal credits expire monthly. Shared and on-demand balances can follow. Check the namespace and agent feature eligibility before routing.

### Google AI Pro · Ultra developer benefits

**API** · Dashboard

Google Developer Program benefits include $10 each month for AI Pro, $40 for Ultra 5x or $100 for Ultra 20x. They can fund eligible Gemini API requests. Claim the benefit and check the linked Cloud billing account. Prepay accounts can require a positive funded balance. Other eligible cloud services can use the same grant.

### Hugging Face PRO · Team · Enterprise

**API** · Mixed balance

$2 monthly compute credits per PRO user or eligible organization seat, shared across eligible compute services. Use HF-routed inference and check remaining account credit. Current pricing requires purchase or upgrade for Free users. The provider API key path has separate billing.

### JetBrains All Products Pack · dotUltimate

**Agent** · Dashboard

Paid personal licenses include 10 AI credits per 30 days. Commercial licenses contribute 20 per seat every 30 days to a shared pool. Check license type and allocation. Use Junie through ACP where supported. Confirm the session uses JetBrains credits because a configured provider key can take precedence.

### Kilo Pass

**API + agent** · Mixed balance

Monthly credit purchase with a tier-dependent bonus of up to 50%. IDE, CLI, gateway and cloud products share a balance. Count the bonus separately. A purchased balance does not establish free usage.

### Mistral Pro · Team API allowance

**API** · Dashboard

Each plan includes two separate monthly allowances for Vibe and for the API. Enterprise depends on the contract. Check the active organization and remaining API budget. Keep pay-as-you-go off. A CLI key that works for Vibe does not establish API coverage.

### Visual Studio · Azure Dev/Test

**API** · Dashboard

Eligible Professional subscriptions include $50 monthly. MSDN Platforms lists $100 and eligible Enterprise subscriptions list $150. Azure OpenAI can qualify. Development and testing only. Confirm deployment access, service availability and the Azure spending limit. Shared cloud usage can deplete the benefit.

### Warp Build · paid agent plans

**Agent** · Mixed balance

Build includes 1,500 credits per month. The higher $200 tier lists 18,000 credits. Warp Agent CLI and Oz cloud work spend credits. Free accounts can buy credits or connect external inference. Check for automatic reloads.

## Free and recurring

### Charm Hyper · Crush

**API + agent** · Mixed balance

The free offer lists 100 Hypercredits per month. Shred subscriptions have weekly and five-hour limits and concurrency caps. Confirm the active grant on the plan page. Subscription and prepaid balances are separate. Purchased credits can be used after the subscription runs out.

### Cloudflare Workers AI

**API** · Dashboard

10,000 Neurons each day. Model prices determine how much text that buys. Workers Free stops at the daily allocation. Workers Paid bills excess. Some models are paid-only. Check both account tier and model permissions.

### Docker Gordon

**Agent** · Usage windows

Docker Desktop and CLI share a Docker account limit. The free plan estimates 40 questions per four hours, 100 per day and 180 per month. Cost depends on context. The windows reset at fixed UTC boundaries. Existing paid tiers end on 31 May 2027. Use for Docker work. Verify client permissions before automation.

### Google Antigravity

**Agent** · Interactive meter

Personal Free and AI Plus have weekly quotas. Paid AI Pro and Ultra add larger five-hour and weekly windows. Trials can differ. The `agy -p` command supports headless work. `/usage` and `/quota` open an interactive view. Verify a machine-readable balance and extra-credit settings before automatic use. Workspace alone does not grant a paid plan.

### Google Gemini Developer API

**API** · Dashboard

Selected models have a free tier with per-project and per-model limits. AI Studio displays the active limits. Check project billing, geography and the applicable rules for data use and end-user applications. The Google Developer Program grant has a separate activation process.

### GroqCloud

**API** · Response headers

For GPT-OSS 120B the table lists 1,000 requests and 200,000 tokens per day. The minute limits are 30 requests and 8,000 tokens. Response headers report daily requests and minute tokens remaining. The account can have different limits. Use for small tasks. A large repository prompt can exceed the minute budget immediately.

### Hugging Face ZeroGPU Spaces

**Compute** · Daily quota

An authenticated free account gets five GPU minutes per day. PRO gets 40. A compatible Space can expose an HTTP endpoint. Check the Space owner, model license, queue and data policy. Additional use can consume prepaid credits. The Inference Providers balance is separate.

### IBM watsonx.ai Runtime Lite

**API** · Dashboard

The SaaS plan table lists 300,000 text inference tokens per month on Lite. For evaluation. Verify the supported model, service plan and region. Keep separate from compute hours and billable foundation model deployments.

### JetBrains Junie Lite · AI Free

**Agent** · Account check

Junie Lite is free with a JetBrains account. Separately, eligible AI Free licenses have 3 AI credits per 30 days. Junie supports ACP. Check that the CLI actually exposes Lite to the account, and pin the exact model. Do not equate free Lite access with credits for other models.

### Kilo Gateway

**API + agent** · Rate limit

Free model requests share a 200-per-hour IP limit across signed-in and anonymous clients. Choose exact free IDs for both main and background tasks. Reject any model whose data collection terms conflict with the project. An IP limit is shared across developers.

### LLM7.io

**API** · Rate limit

The provider lists up to 100,000 input and output tokens in a rolling 24-hour window for a free token. Limits also apply per hour, minute and second. Availability can fall with demand. Confirm the current free model list and support for tool calls.

### Mistral Vibe Code

**Agent** · Dashboard

Free mode has a monthly allowance to try Vibe and Studio. Pro and Team have separate monthly budgets for Vibe and API usage. Free mode covers Vibe and Studio. A regular API key on Free returns 402. See the separate Pro and Team API allowances.

### Netlify AI Gateway

**API + agent** · Dashboard

The credit-based Free plan has 300 credits per month for the whole team. AI inference uses 180 credits per dollar. Deploys and other services also consume credits. The gateway needs a project with an existing production deploy. Check the team’s per-minute limit. Exhausting the shared balance can affect live sites.

### Ollama Cloud

**API + agent** · Mixed balance

Free has a monthly starter-model allocation. Paid plans list $60 Pro, $300 Max and $1,000 Team in monthly usage value. Purchased credits can follow included usage. Keep local hardware inference separate and avoid cloud fallback when local-only work is requested.

### OpenRouter free variants

**API** · Rate limit

20 requests per minute and 50 daily for `:free` variants. The daily allowance rises to 1,000 after qualifying credit purchases of $10. Failed requests count. Lock the exact `:free` ID and provider data policy. Exclude automatic selection and paid fallback. A cash balance does not measure free requests left.

### Routeway

**API** · Rate limit

The free plan lists 200 requests per day on experimental models with one request at a time. Core Pro advertises separate DeepSeek tokens and 300 free model requests per day. Check availability, data terms and top-up settings before routing.

### SiliconFlow China

**API** · Rate limit

Selected models have zero inference charges and model-specific rate ceilings. Check the Chinese endpoint and account-specific limits. Do not infer the international catalog from the Chinese price schedule. Review regional data policies.

### Vercel AI Gateway

**API** · Dashboard

$5 per month on the free tier. Starts on the first request. Eligible models only. Purchasing Gateway credits moves the team to paid billing and ends the monthly grant. Use the Free Credit filter and disable paid routing. Separate this from v0 and subscription API grants.

### Z.ai Flash API

**API** · Rate limit

The model pricing table marks GLM-4.7-Flash and GLM-4.5-Flash free. Check live availability. Use exact IDs and require zero input and output prices. Other Flash and FlashX variants can cost money. A model named Flash does not select the editor’s Fast mode.

## Promotional access

### Cline free models

**Agent** · Account check

Cline marks some hosted models FREE in the model selector. The list can change. Require a current free listing for each model and mode. Installing the client or adding a provider key does not supply free inference.

### CodeBuddy

**Host** · Dashboard

The Free promotion lists access to all models and up to 99 automated tasks. Paid plans have monthly credits. Check the active regional offer, task type and expiry. A task count does not establish a general API allowance.

### OpenAI API data sharing program

**API** · Dashboard

Eligible organizations can get complimentary daily tokens for specific models by sharing API traffic. The allowance depends on the organization and model group. This requires an explicit data sharing decision. Exclude confidential work. Tool fees and excess use can cost money. Never enable sharing from a skill.

### OpenCode Zen / Console free models

**Agent** · Rate limit

The catalog lists temporary free offers such as Big Pickle, DeepSeek V4.1 Flash Free, HY4 Flash Free, MiMo-V2.6-Flash Free, Muse Ember 1.1 Free, SubQ Savant 1.4 Free, Tidepool Alpha Free, Seaglass Alpha Free, Flint 1.1 Free and Iceman Free. Only the OpenCode client can use free chat models. Other clients get 403. The table lists zero retention by the providers of DeepSeek V4.1 Flash Free and HY4 Flash Free. Tidepool and Seaglass can use data to improve the model. Check the current terms and helper model prices. SubQ Savant can retain requests for abuse review. Muse Ember has regional restrictions and a 30-day retention period. Check any model-specific daily cap.

### Pollinations

**API** · Mixed balance

Some public models have a zero price. Check the live price and model owner. `GET /account/balance` and `GET /account/usage/daily` report account information with the appropriate permission. A budget on a key can hide the full balance. Exclude paid and earned funds from any estimate of free access.

## More coding plans

### Baidu Qianfan Token Plan · China

**Agent** · Dashboard

Personal token packs can serve several supported agent and coding tools. Check shared consumption on the console. Use the plan configuration for the tool. Protocol compatibility alone does not grant API automation rights.

### BytePlus ModelArk Coding Plan

**Agent** · Dashboard

An individual subscription covers designated AI coding tools that include OpenCode. Use only within supported products and scenarios. Do not treat the plan endpoint as a general API. Check current availability in the account region.

### Chutes Plus · Pro

**API** · Dashboard

Plus costs $10 per month for 2,000 requests per day with a $50 monthly value cap. Pro costs $20 for 5,000 per day with a $100 cap. Check both limits and model eligibility. Discounted pay-as-you-go charges can apply after the included allowance.

### Claude Code · native subscription

**Agent** · Interactive meter

Eligible individual and organization seats include native Claude Code usage. Chat and coding can draw from the same plan. Keep sign-in within the authorized Claude client. Do not copy OAuth tokens into an adapter. Use the separate API grant for third-party automation when eligible.

### ClinePass

**Agent** · Account check

Cline advertises a $9.99 monthly standard rate for a curated set of open-weight models in its CLI and IDE. Check current availability and model coverage in Cline. Exclude provider keys and models outside the plan.

### Command Code Go · GOAT · Pro · Max

**Agent** · Interactive meter

Go lists up to $10 of monthly usage for $1. GOAT lists up to $100 for $10. Five-hour and weekly caps also apply. Use `/usage` in the CLI. Extra prepaid credits can fund requests after either limit. Check those settings first.

### Cursor / Grok Build · legacy plans

**Agent** · Dashboard

Existing Start, Pro, Pro+, Ultra and Teams customers can retain legacy terms. Allowances vary by plan and model group. Separate included pools and on-demand fees. Check Start separately. Associate the account with one current or legacy plan to avoid duplicate capacity.

### Factory Droid

**Agent** · Dashboard

The individual price table lists $20, $100 and $200 levels with access to the CLI and SDK. Check current plan limits, model multipliers and extra usage settings. Separate team computer hours from model capacity.

### Fireworks Nexus Pro · Team

**Agent** · Dashboard

Pro lists $8 per month. Team lists $10 per seat per month. Both include open models up to a plan cap. Require a policy that fixes the covered model. Exclude automatic routing and separately billed frontier models. Check user, team and account limits.

### LM Studio Bionic+ and Pro

**Agent** · Dashboard

Bionic+ lists $20 per month for hosted models. Pro lists $100 and five times the usage limit. Extra credits cover use beyond the plan. Check the selected account and model in Billing and Usage. Local and LM Link sessions do not use cloud credits.

### Meta Muse Code

**Agent** · Account check

Flat monthly plan for the Muse Code client. The credential issued at CLI onboarding is for Muse Code only. Additional Meta Model API keys incur pay-as-you-go charges.

### NanoGPT Pro

**API** · Account check

60 million input token units per week. Cached inputs count. Model weights can vary. Use `GET /api/subscription/v1/models?detailed=true` and `POST /api/subscription/v1/chat/completions`. Require a subscription-only key, no paid routing and a separate check of remaining units.

### Nous Portal · Hermes Agent

**Agent** · Dashboard

The free plan lists free models. Paid plans include model and tool usage subject to plan windows. Check the Portal sign-in, model and tool balances. Direct API keys have separate billing. A linked ChatGPT plan uses that account’s allowance.

### Qoder

**Agent** · Interactive meter

Free has limited basic model messages. Pro, Pro+ and Ultra have monthly credit quotas. CLI `/usage` shows the plan, used and total credits, plus dates. Verify which models and clients can use any free allowance.

### Qwen Plus · Pro

**Agent** · Account check

Qwen Account subscription sign-in gives access to Qwen Code and Agent through Qwen OAuth. Use the supported sign-in flow. The old free Qwen OAuth allowance and QwenCloud Token Plan are separate offers. Do not count them as extra Plus credits.

### StepFun Step Plan · China

**Agent** · Account check

Monthly plans provide access to multiple models through a routing service. Skip automatic selection when the router chooses the model. Require a fixed covered model and a visible allowance before use.

### Volcengine Ark Coding Plan · China

**Agent** · Dashboard

The personal plan shares limits across approved coding tools. Weekly and monthly caps apply. Check the current Agent Plan offer for new accounts. Supported tools and approved agent use only. Direct general API use is excluded.

### Xiaomi MiMo Token Plan

**Agent** · Account check

The provider offers a coding plan with its own key and endpoint for tools such as OpenCode and Codex. Check the plan and eligible models on the platform. Keep ordinary API billing separate. Confirm that the proposed workflow is supported.

### Z.ai GLM Coding Plan

**Agent** · Dashboard

Coding subscriptions have tier-specific five-hour and weekly limits. Model choice affects use. Check the approved client list, endpoints and regional terms. Standard API keys and a Chinese BigModel plan require separate checks.

### ZenMux Builder

**API** · Dashboard

Starter, Max and Ultra list 50, 300 and 800 Flows per five hours respectively. Weekly limits also apply. Free covers Studio Chat only. Check the current subscription badge and the model cost in Flows. Exclude pay-as-you-go models.

## Project grants

### Atlas Cloud Open Source Program

**API** · Application

Selected projects can receive inference credits. The published offer goes up to $1,500 a month. Duration varies by tier. The project must integrate Atlas Cloud and display a badge. Check the approved scope and expiry before use.

### AWS Activate

**Compute** · Application

Eligible startups on a paid AWS plan can apply. The offer starts at $1,000 for self-funded founders and lists higher awards for other tiers. Check eligible Bedrock models and Kiro charges against the actual award. Excess usage can reach normal AWS billing.

### Claude for Startups

**API** · Application

Eligible companies can get Claude API credits. Partner venture funds can offer additional grants up to $100,000. The grant applies through Claude Console. Calls through AWS, Google Cloud and Azure do not qualify.

### Google for Startups Cloud Program

**Compute** · Application

Qualifying startups can receive up to $350,000 in cloud credits over two years. Check the approved tier, eligible Google models, annual coverage and billing account. Treat the balance as shared with infrastructure.

### Kilo Open Source Sponsorship

**Agent** · Application

Approved projects get seats and code review access. Growth can include $20 to $100 monthly. Premier can include up to $200 monthly. Credits expire each month. The program requires reviews on public pull requests and active use. Keep the award with the sponsored project.

### Microsoft for Startups

**Compute** · Application

An approved Azure sponsorship can cover models sold directly by Azure. Third-party models, including Anthropic, and Marketplace charges are excluded. Check the model seller and subscription before deployment.

### OpenAI for Startups

**API** · Application

Partner funds can arrange API credits and rate limit increases for eligible startups. Verify the approved API organization, remaining grant and expiry. A higher rate limit alone has no monetary value.

### Vercel Open Source Program

**Compute** · Application

The program lists $3,600 in platform credits across three years for the approved project. Marketplace providers are excluded. Verify AI Gateway coverage in the award before attributing any inference to this grant.

## Grants and trials

### Alibaba Cloud Model Studio · Singapore

**API** · Dashboard

The new-user offer for first-time Singapore activations has a 90-day quota period under the September change. Check eligible models, activation date and remaining trial tokens. This offer is separate from the interactive Token Plan.

### Anthropic · Claude for Open Source

**Agent** · Account check

Six months of Claude Max 20x for approved applicants. Package authors can qualify through 500 dependent repositories, 100 dependent packages or 200,000 combined monthly downloads, among other routes. The application has additional eligibility criteria. Check the actual award and expiry. An awarded seat does not guarantee a separate API grant.

### AWS Free Tier

**Compute** · Dashboard

New accounts receive $100 of AWS credits and can earn up to $100 more through activities. Check the credit exclusions, region and service access. Do not assume every Bedrock model or third-party marketplace fee is eligible.

### Cerebras Inference

**API** · Dashboard

New accounts can receive $5 after payment verification. It expires in 30 days. Treat this as a trial. Check the remaining balance and separate rate limits for total and uncached tokens.

### Cohere trial key

**API** · Rate limit

Trial keys have a monthly cap of 1,000 calls plus model-specific limits. Use for permitted evaluation only. Distinguish trial and production credentials and check model support for tools.

### GitHub Copilot · maintainers and education

**Agent** · Quota API

Verified teachers and eligible maintainers of popular open-source projects can get Copilot Pro at no cost. Verified students have a separate Student plan. Copilot Student currently uses automatic model selection. Keep that plan out of routes that require a fixed model. Verify each grant against the same Copilot budget.

### GitLab Ultimate trial

**Host** · Dashboard

Eligible Free namespaces that start an Ultimate trial receive 16 GitLab credits per user for Duo evaluation. Check trial dates and namespace restrictions. Some proxy requests return 402 even when credits remain.

### Google Cloud Gemini express mode

**API** · Dashboard

Eligible new users can try the free tier for up to 90 days within specified quotas. Check billing status and the trial deadline. Keep separate from AI Studio free-tier access and Google AI subscriptions.

### Microsoft Azure for Students

**Compute** · Dashboard

Verified students can receive $100 of Azure credit without a payment card. Check deployment, region and offer eligibility for each service. A cloud credit does not guarantee access to a specific Foundry model or marketplace product.

### Nebius Builders

**API** · Account check

The program offers $25 of Token Factory credit along with separate cloud and partner benefits. Verify award, expiration and available inference models. Exclude non-inference partner credits from the balance.

### OpenAI · Codex for Open Source

**API + agent** · Account check

Maintainers can apply for six months of ChatGPT Pro with Codex, API credits and conditional Codex Security access. Verify each benefit separately after approval. Do not count the same Pro subscription twice or assume it qualifies for paid subscriber grants.

### Sber GigaChat Freemium · Russia

**API** · Dashboard

The individual legacy offer describes 365 million tokens divided across models for 12 months. New users moved to cloud.ru terms in September 2026. Check eligibility, geography and the exact model balance. Do not assume renewal or availability for new users.

### Scaleway Generative APIs

**API** · Dashboard

New customers get one million free tokens. Paid usage follows the grant. Track the remaining balance and set an independent cost limit.

### Zencoder

**Agent** · Dashboard

Pro trials stop after seven days or 5,000 credits, whichever comes first. The paid Pro offer lists 30,000 credits per month. Check access to the selected client and any conversion to paid service. Do not count the trial as a renewal.

## Interactive only

### Alibaba Cloud Model Studio / QwenCloud Token Plan

**Agent** · Dashboard

Personal and team plans include monthly credits through a dedicated coding endpoint. The rules allow calls initiated interactively in supported tools, including skills. They exclude automation scripts, custom backends and noninteractive batches. Keep background routing off.

### Featherless Chat

**Host** · Account check

The $25 Chat plan is for human chat. Developer and Business have separate terms. The human-only restriction excludes coding automation. Developer API inference is metered. Do not assign the Chat allowance to an agent.

### Kimi Code membership

**Agent** · Interactive meter

New memberships have a rolling five-hour window. Older plans can still have a weekly limit. Devices and keys share the allowance. Kimi explicitly limits this subscription to personal interactive use. Exclude unattended delegation even when a compatible coding client accepts the key.

### Tencent Cloud TokenHub Coding Plan · China

**Agent** · Dashboard

Personal subscriptions support a list of clients such as CodeBuddy, Cline and OpenClaw. The rules prohibit API automation scripts, application backends and noninteractive batches. Use the supported personal workflow only.

## Host and workspace plans

### BLACKBOX AI

**Agent** · Account check

A CLI and managed enterprise accounts exist. No universal recurring inference grant was verified. Verify the account key, model list, remaining included value and extra usage terms. Do not infer free compute from CLI availability.

### Bolt.new

**Host** · Dashboard

Free includes up to 300,000 tokens per day and 1 million per month. Both limits apply inside the builder. Do not treat app hosting or a Bolt token budget as an inference API key.

### Codebuff

**Agent** · Account check

The pricing page lists monthly subscriptions and separate credit purchases. Check which models the coding client uses and whether purchases follow the plan. No reliable balance query was established here.

### Devin · Windsurf

**Host** · Dashboard

Free, Pro, Max and Teams have self-service account terms with included usage and on-demand credits. Check the actual account and shared workspace. Treat hosted tasks as a separate integration. Check permissions before sending a repository or starting remote work.

### Lovable

**Host** · Dashboard

Free includes five build credits per day up to 30 per month. It also includes a separate cloud allowance. Keep builder tasks, runtime AI, connectors and hosting separate. Daily build credits expire.

### Modal Starter

**Compute** · Dashboard

Starter includes $30 in monthly compute credits. These credits explicitly exclude the hosted Model API. Possible use for self-hosted open weights on approved compute. Check GPU cost, model license and idle costs. No direct hosted model allowance.

### Perplexity Enterprise Pro · Max

**Host** · Account check

Subscription features include hosted research. Perplexity explicitly excludes API use from these enterprise seats. Keep hosted research and any separately funded API organization distinct. Exclude old assumptions about complimentary monthly developer credit.

### Replit Starter · paid workspaces

**Host** · Dashboard

Starter includes limited daily credits for work in Replit. Paid plans have their own credits. Check the cost of the agent, deployment and compute. Exclude the workspace balance from a generic model selector.

### Tabnine

**Host** · Account check

Enterprise assistants can use customer models or reserved provider token capacity. The provider charges for Tabnine-supplied model tokens. Verify a prepaid allocation and an approved use case before treating it as available capacity.

### TRAE

**Host** · Dashboard

Free has limited autocomplete. Paid plans add usage allowances. Check agent eligibility and regional edition. Autocomplete alone cannot fund a delegated coding job.

### Vercel v0

**Host** · Dashboard

Free access and paid team plans. The team offer lists $30 in monthly credits per paid user and $2 of daily login credits. Check feature eligibility and API billing separately. Sign-in credits and Vercel AI Gateway allowances have different rules.

### Zed Pro · Student

**Host** · Dashboard

Pro includes $5 of hosted model credits per month. Verified university students can get $10 per month for a year, with model exclusions. Set the additional spending limit to zero. External ACP agents can use their own accounts. Connecting an agent does not transfer Zed credits to it.

## Research tools

### Brave Search

**API** · Mixed balance

Brave lists $5 in monthly free credits on its API plans. Check the balance and the cost of Search or Answers. A prepaid balance can cover extra calls.

### Exa

**API + MCP** · Monthly credits

The free API plan lists $10 per month plus an onboarding bonus. The keyless MCP server has daily limits. Agent runs require authentication. The provider also lists conditional education and startup credits.

### Firecrawl

**API** · Quota API

Free includes 1,000 credits per month. Use `GET /v2/team/credit-usage` to check the team balance. Check paid plan overages before sending a crawl. One request can process multiple pages.

### Parallel

**API + MCP** · Rate limit

The free MCP service offers search, fetch and web decisions at variable limits. Research requires sign-in. The API offer lists $5 per month with a card on file. Keep signup credits separate and verify billing before use.

### Tavily

**API** · Quota API

The free tier includes 1,000 API credits per month. Check `GET /usage` for the key and account. Use the plan limits and separate any pay-as-you-go allowance. Research can use more credits than a search.

### You.com

**API + MCP** · Rate limit

The free MCP profile lists 100 searches per day without a key. New API accounts can receive a separate $100 starting grant. Verify the specific search or research endpoint and keep any one-time grant separate.

## Check before use

### Cerebras Code

**API** · Historical offer

Cerebras announced Pro and Max subscriptions for supported coding integrations. Its launch page listed $50 and $200 per month. Historical offer. Check current availability and remaining plan quota before relying on it. The separate Inference API trial is time-limited.

### Cloudflare AI Gateway and startup credits

**API** · Billing check

Unified Billing can share prepaid credits across Workers AI and other providers. The startup program excludes Workers AI for new participants. Count the standard Workers AI free allowance only once. A gateway balance can contain purchased funds.

### DigitalOcean Gradient

**API** · Mixed balance

Serverless inference can use promotional credits, an inference balance or a general prepaid balance. Check which source pays next and whether auto-reload is active. No recurring free allowance was established.

### GitLab for Open Source and Education

**Host** · Excluded

The community subscriptions include Ultimate features and compute minutes. GitLab excludes the regular grant of included AI credits. Check for an explicit evaluation award or separately funded pool. CI minutes cannot pay for Duo.

### ModelScope API-Inference · China

**API** · Community report

A community guide describes free inference for eligible registered users with an Alibaba Cloud link and identity verification. Confirm the current provider terms, region, account limits and exact model in the console. Treat this as a lead until verified.

### SambaNova Cloud

**API** · Historical offer

SambaNova announced $5 of launch credits that expired after three months. Its editor integration describes a free account. Neither establishes a current recurring inference grant. Verify a live balance before use.

## Retired or closing

### Gemini CLI · consumer Google login

**Agent** · Closed

Consumer Google login for Gemini CLI and Gemini Code Assist stopped on 18 June 2026. Check Google Antigravity for eligible subscriptions. Evaluate enterprise contracts and Gemini API credentials separately.

### GitHub Models

**API** · Closed

GitHub retired its playground, catalog and inference API on 30 July 2026. Remove historical free GitHub Models quotas from forecasts. GitHub Copilot remains a distinct product.

### Google Jules

**Host** · Closing

Read-only after 11 November 2026. Shutdown scheduled for 31 December 2026. Exclude new jobs. Existing users should export their work before closure.

### Sourcegraph Cody

**Host** · Closing

End of life scheduled for 31 January 2027. Avoid a new adapter. Verify the replacement product and its billing independently.
