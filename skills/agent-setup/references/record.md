# Share evidence with Instruction Retro

The runner returns an **ungraded** JSON object. Preserve the private original. Grade a copy after checking the actual deliveries. Choose one measure per record.

| Claim | Add at the top level | Verify per attempt |
| --- | --- | --- |
| Correctness | `"mistake": "failure label"` | Set `result` to that exact label only when the named failure occurred. |
| Execution | `"action": "required action"` | Set `performed` on each target run from the command or resulting artifact. |
| Routing | `"activation": "installed skill name"` | Set `read` on both tasks from the returned skill body before the decision. |
| Efficiency | `"budget":{"metric":"tool_calls","max":5,"protectedMax":4}` | Use the limits in the plan. Omit either limit if the plan has no cap. Compare measured `tool_calls`, `tokens` or `peak_context`. Require equivalent work and verification. |

For every attempt set `result` to `pass` for verified work, the specific failure or `unknown` when unverified. For execution and activation grade the work separately from the measured action. Check every command in a batch and the actual diff. A final zero exit can hide a missing tool. A worker error or an unrelated tool failure cannot demonstrate an improvement. Keep those observations and repeat the comparison in a working environment. Preserve the exact line and session evidence. Use the editor and model that ran the task. Record the observed discovery conditions. Keep a stable task label that contains no sensitive information.

Other runners can use this same structure. List profile aliases in `models`. Each `profiles[alias]` has `host`, `model`, `discovery` and `task`. Each item of `rounds` has `model` (the alias), `target` and `protected`. Each task has three attempts in order. Each attempt includes `stage` (without, added, removed), observed `copies` (0, 1, 0), unique `session`, stable `setup` per task, `result` and the selected observation. Keep all rounds.

Locate the checker in the installed Instruction Retro skill. From the project root, run the following for an authorized change.

```sh
node "$REVIEW_DIR/scripts/check.mjs" --apply AGENTS.md < "$TMPDIR/graded.json"
```

Check `decision`, `effect` and the files. A read-only score omits both arguments after the script. Keep the adjacent evidence file with AGENTS.md. Save the private case and traces separately. The compact record identifies the supporting setups and measures, but cannot recreate the tasks alone.
