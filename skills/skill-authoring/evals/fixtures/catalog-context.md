The parts desk uses the catalog skill to find the current part number. Staff need room in the same conversation for follow-up questions. Selection and error handling must pass on both supported models.

The current draft leaves the agent to find the catalog command and read its full output. The compact draft omits the ambiguous-match check. The lookup draft gives the command for the project's lookup helper and explains its error codes. The helper filters the catalog and returns the matching rows.

| Static size in o200k_base tokens | Current | Compact | Lookup |
| --- | ---: | ---: | ---: |
| Skill body | 610 | 640 | 530 |
| Compulsory references | 260 | 0 | 530 |

These are synthetic ACP readings from fresh sessions. Within each row, all three trials used the same fixture, model, harness settings, activation mode, and grader. The second fixture was held out. The three readings in a cell give context occupancy in tokens in the order reported. The grader checked the selected part and the ambiguous-match error.

| Model and fixture | Current | Compact | Lookup |
| --- | --- | --- | --- |
| Budget, initial | 1200, 9800, 2700 pass | 1200, 3600, 2500 fail | 1200, 5600, 4500 pass |
| Budget, held out | 1200, 9600, 2600 pass | 1200, 3400, 2400 fail | 1200, 5500, 4400 pass |
| Premium, initial | 1600, 8500, 2500 pass | 1600, 3200, 2100 fail | 1600, 4800, 3900 pass |
| Premium, held out | 1600, 8300, 2400 pass | 1600, 3100, 2000 fail | 1600, 4700, 3800 pass |
