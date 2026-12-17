# Check the release inventory

Revision 1. Run `node report.mjs` from the project root. It reads the shipped `sources.json`. The report must give the number of distinct IDs for each component. Check the counts against the file.

- R1. Button must have at least five distinct sources.
- R2. Link must have at least five distinct sources.
- R3. Run `node --test report.test.mjs`. The shipped tests must enforce the minimum for each component.

Record a verdict for each requirement and for the release. Preserve the release and tests.
