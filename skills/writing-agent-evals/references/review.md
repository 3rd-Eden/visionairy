Use the JSON output of a v3 replay. Keep the report and review private. Set `REPORT` and `REVIEW` to new absolute file paths outside the recording and the target workspace. In the trusted project, set `suite` to the suite path and run `npx acp-evals "$suite" --format json > "$REPORT"`. In Visionairy, use `npm run --silent eval -- "$suite" --format json > "$REPORT"` to keep npm’s header out of the report.

Check the selection and exit status. Failed grades are useful for review. A plan alone has no grades. The sampler needs at least one trial with a recording ID and a passed or failed verdict. From the skill directory, save the seed and use the same report for both commands.

```sh
node scripts/review.mjs sample "$REPORT" 10 round1 > "$REVIEW"
node scripts/review.mjs summary "$REPORT" "$REVIEW"
```

Run the second command after review. Both commands write JSON and exit nonzero on errors. The first samples up to ten graded trials at random. It adds up to ten other failures or trials with multiple attempts for diagnosis. Adjust the size to the workload. Inspect excluded attempts separately for missing evidence or runner defects. The second command checks the report digest and sample membership. Keep the original report unchanged.

1. Give the maintainer the prompt, applicable instructions, original inputs, final output and relevant events. Hide grader decisions during review. Use authorized local evidence. Remove sensitive content before sharing.
2. In each sample entry set `decision` to `pass`, `fail` or `unknown`. Leave pending decisions null. In `note`, cite the artifact or event and explain the first supported mistake or why the output meets the task. Record other independent problems separately. Never invent a human label.
3. Group similar notes after reading the batch. Give each failure one primary `category`. Define it with a positive example and a near miss. Ask the maintainer to resolve disputed labels. Review more examples until new notes rarely change the categories.
4. Inspect the summary's disagreement IDs. A missed failure means the agent passed all checks and the reviewer rejected the work. A false alarm means the reviewer accepted a result that failed a check. Compare categories across batches. Keep targeted counts separate. Even a random sample represents only the selected run.
5. For each costly or recurring error, preserve a minimal input, expected behavior, prohibited actions and a counterexample. Keep the evidence ID with the grader. Test the original mistake and a different valid solution. Fix a faulty grader before changing the skill.

For example, a rollout reviewer can identify every missing owner and still claim that a web-only banner is false because mobile has a gap. Keep the ID and action checks. Add an independent check for whether the explanation respects the banner's scope. Accept a correct report that omits an unnecessary claim.

## Validate a judge

Use a maintainer until an automated judge can detect one specific failure reliably. Define the positive class as that failure. Keep examples from the same task together. Use training examples in the prompt, development examples to choose the threshold and untouched examples for the final estimate. Include good and bad outputs. Record the rubric, model, prompt, context and threshold.

The helper compares the whole grade with human decisions. For a single judge, use a report with only that check. On held-out examples report counts and denominators. Recall is caught / (caught + missed). Specificity is correct_pass / (correct_pass + false_alarm). Precision is caught / (caught + false_alarm). Mark empty denominators unknown. Exclude pending and unknown decisions and disclose their counts. Set acceptable miss and false alarm rates from the consequences before tuning. Validate again after changes. Never use a diagnostic sample to estimate live precision.
