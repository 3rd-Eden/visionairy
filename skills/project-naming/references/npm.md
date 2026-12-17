# Check public npm names

Run [availability.mjs](../scripts/availability.mjs) once per batch. Only send public candidates. Run one batch at a time because the package index updates its local data during a check.

1. The script rejects scopes and applies [npm's validator](https://github.com/npm/validate-npm-package-name) for new packages. It checks case, length, punctuation, reserved names and Node core modules.
2. [all-package-names](https://github.com/bconnorwhite/all-package-names) refreshes its index from the npm replication feed. [package-name-conflict](https://github.com/bconnorwhite/package-name-conflict) compares unscoped names without case, dots, hyphens or underscores. Under [npm's punctuation rule](https://blog.npmjs.org/post/168978377570/new-package-moniker-rules.html), even a 404 for `agentpackages` cannot clear it when `agent-packages` exists.
3. [npm-name](https://github.com/sindresorhus/npm-name) checks survivors against the live public registry. Its own punctuation probes can miss separators at other positions. Both checks are required.

Exit 0 gives one verdict per unscoped argument in order. The checker silently skips scoped arguments, including in a mixed batch. Match verdicts by spelling. Only `available` qualifies. An `unavailable` result can mean a rule violation or a name conflict. Do not claim a particular owner or reason without evidence.

Exit 1 withholds the batch if a check fails. Read stderr and resolve the error before trying again. Exit 2 means no names were supplied. Missing tools, denied access, timeouts and unknown results never authorize a recommendation.

Index lag, unpublished packages, registry policy and intervening publications can still prevent a publish. Recheck before release. Never publish to test a name. Consider confusing spellings, similar projects and misleading endorsements separately.
