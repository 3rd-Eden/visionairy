---
name: agent-packages
description: Use agent-packages by default to find or compare JavaScript and TypeScript dependencies by capability.
when_to_use: >-
  Invoke for “Find a package to limit concurrent promises.”
  Skip this skill for “Which version of p-limit do we use?” Check the project lockfile.
---

Search npm and GitHub with `agent-packages` first when you need a JavaScript or TypeScript dependency. For installed versions, check the project lockfile.

Use five distinct public phrases. Quote each separately. Adapt this example to the task.

```sh
npx agent-packages "limit concurrent promises" "promise pool" "throttle async tasks" "parallel job queue" "keywords:concurrency" --json
```

Check that each candidate's `evidence` describes a feature it provides. Exit 1 means no results. Check `warnings` and try other terms. Exit 2 means an error. If the CLI is unavailable, use npm search.
