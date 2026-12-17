# CLI · revision 1 · R2 and R3

From the checkout root, check `node --test count.test.mjs`. Use the accepted named export `count(ids)` from `./count.mjs`. The caller supplies a component name followed by zero or more verified string IDs. Preserve case. Do not fetch, validate or execute sources. Make no changes outside `show.mjs` and `show.test.mjs`.

Add the public command. Write Node tests that run the real command and check successful exit and exact output. `node show.mjs Link a b b` prints `Link 2` and a newline. `node show.mjs Button` prints `Button 0` and a newline.

Run `node --test show.test.mjs`. Return changed files, results and usage. If the library result conflicts with the examples, stop and return the input and result to the coordinator.
