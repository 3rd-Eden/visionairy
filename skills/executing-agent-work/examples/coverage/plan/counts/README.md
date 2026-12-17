# Print the source count

Revision 1. This plan is approved for the local example. Work offline. Use the current session to implement the remaining change. No worker delegation, downloads or installs. An independent verifier may inspect this example in a fresh session on the same host if authorized. No other providers.

## Agreement

- R1. The library counts distinct, case-sensitive source IDs without mutation. The caller owns validation.
- R2. `node show.mjs NAME [ID ...]` prints the supplied name, one space, the distinct count and a newline. A name with no IDs has count zero. Use the library.
- R3. The shipped tests must cover repeated IDs in the library and invoke the command with repeated IDs and with no IDs. Check successful exits and exact stdout.

## Schedule

The library assignment owns `count.mjs` and `count.test.mjs`. Recheck it with `node --test count.test.mjs`. Its passing export releases [the CLI assignment](handoffs/cli.md). Keep the accepted library intact. The coordinator runs `node --test count.test.mjs show.test.mjs` and checks the public command after integration. Require independent confirmation of R1 through R3 before closing.

## Run this plan

Read [the goal](GOAL.md). This starts work on the example.

```text
/goal Use $executing-agent-work with plan/counts/GOAL.md at revision 1. Finish the source counter. Finish when independent checks confirm the library, command and shipped tests meet R1 through R3. Report gaps and total cost.
```
