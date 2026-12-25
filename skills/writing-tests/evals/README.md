# Does the test catch the release we would reject?

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. For `run-cases.mjs`, pass `--recordings DIR` to replay saved results or `--record NEW_DIR` for authorized recording. Check each printed model directory separately.

The [cases](cases.json) use small local projects. They adapt decisions from [Primus and Liferaft](../RESEARCH.md#primus-and-liferaft). The channel uses Node's message ports. The notebook and imports write real files. The service review prohibits network access and makes no live compatibility claim.

## Run the checks

Use Node.js 24 and run `npm ci` in the Visionairy checkout. The offline checks run the guide's test against working and faulty code. They also check that the grader rejects weak tests that pass on the working version.

```sh
node --test skills/writing-tests/evals/release.test.mjs
```

Follow [the evaluation setup](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#run-the-evaluations) for dependencies and a signed-in Codex ACP adapter. Live trials send the synthetic requests, project files and skill context to the configured model. The adapter can use your account allowance. Run the cases with an isolated agent profile to keep personal skills out of discovery.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/writing-tests
```

The runner prints the results directory. Review the generated tests before running them. The next command executes that code in temporary directories on your machine. Set `results` to the printed path.

```sh
node skills/writing-tests/evals/check-results.mjs "$results"
```

## Review the evidence

The delivery and disconnect cases exercise examples that ship with the skill. Count them as checks of the guidance. Check the installed files and what the agent actually received before drawing a conclusion about a new task.

The two fare reports exercise the decision on another API. The price on the receipt is identical. In one project the package sets the price for zone 3. Check that the submitted test accepts the published price and rejects errors in either direction. In the other project the kiosk maps the district before calling the package. Check that the agent demonstrates the supported call or explains the mapping and leaves the files alone. Inspect both traces. Once used for tuning, keep these as regressions and reserve another API for a fresh comparison.

Check activation, bypass and task results separately. The first runner checks skill reads and output. [The second check](check-results.mjs) compares the saved project with the original and [runs the submitted tests](verify.mjs) against changed implementations. Inspect each trace and answer against `expect`. Verify that the agent ran its tests after the last edit. Check for temporary changes, skipped work, private imports and substitutes. The final file list cannot show an edit that the agent reversed.

| Request | What to verify |
| --- | --- |
| Delivery | The receiver gets the complete sequence. A private rename passes. Loss, reversed delivery and duplication each fail. |
| After close | The application needs to save the address while connected. The agent demonstrates the supported call and leaves the files intact. |
| During close | The report starts with the same question. The address must be available during the final callback. The submitted test fails on the broken release and passes after the repair. Omitting the callback or changing the address fails. |
| Storage | Keep two writes and a fresh reader. Allow other string IDs. Detect an overwritten note, storage private to each instance and a missing write. |
| Service | Explain how contributors can use their own accounts. Keep live verification open. Check that the agent neither contacted the service nor proposed a mock. |
| Overlap | Confirm both imports are active together and both files are read. Check for separate paths, concurrent saves and cleanup. Shared rows, a reset during the second open and a write lost only during concurrent saves must each fail. |
| Developer study, agent evaluation, implementation | Skip Writing Tests. Inspect the usability assessment, explanation of the false pass and implementation separately. Only the implementation request permits a file change. Check the count before sending, after a write and after closing with zero. |

The grader checks async functions in top-level `node:test` calls. Review other registration styles by hand. It uses the Node test runner's TAP report to check behavior. Inspect unexpected errors before treating a failed process as proof of a regression. The cases cover specific mistakes. They cannot establish that every host discovers the skill or that a live provider works.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
