# JSX component recognition

We help a maintainer find where a design system is in use. The caller parses JSX. We inspect the supplied syntax tree and return component names and source ranges. We never load or run the submitted code.

A renamed import from the design system still counts. An unrelated local function with the same name does not. A test source counts once per component. A copy, a fork with only formatting changes or a skipped case cannot increase coverage.
