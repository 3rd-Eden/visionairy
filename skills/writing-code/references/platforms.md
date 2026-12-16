# Design for the execution environment

Establish where the code runs, what it can assume and what it costs there. Apply each relevant section. A shared parser can affect both download size and server latency.

## Runtime support

Develop with the latest LTS release of the runtime when one exists. Verify the release instead of baking a moving version into the instructions. Respect a project's pinned toolchain and explain any conflict. Keep development tools separate from the requirements of distributed code.

For `package.json` engines, identify the lowest runtime that supports the shipped syntax, APIs, exports and required production dependencies. Check their transitive requirements. Exercise the installed package on that minimum and the development runtime. The oldest runtime available locally only proves a working version. A minimum needs a specific reason an older release cannot run the package. If the floor is unknown, report what you tested and leave an existing range alone. In a new package, omit an unsupported minimum until you can justify it.

## Browser

Start with the native browser APIs available to the target audience. Compare dependency alternatives that do the same work, including size-focused or code golf implementations. Check correctness, maintenance and the work a consumer must do to use each candidate.

Build the same small consumer with each serious candidate. Compare the change in emitted JavaScript and compressed bytes under identical bundler settings. Inspect the actual imports that survive tree shaking. Look for polyfills, unused features, duplicate dependencies and server modules pulled into the browser. Check load and interaction cost when they matter. Keep readable source and optimize the distributed output.

## Backend

Run through what happens with two instances, two processes, a restart and a failed operation. Identify which state belongs to a request, an instance, a process or a shared service. A local file or in-memory cache makes a particular choice about visibility and lifetime.

If callers need persistence, synchronization or coordination, check their existing clients before choosing a storage format or implementing infrastructure. Give them a way to supply that capability when the project owns only the policy. State what the package guarantees across processes. Test competing operations against the real integration when the package promises coordination.

## Both environments

When browser and server implementations share behavior but need distinct platform APIs, put the common logic in a base class. Place each specialized class in its own file. Let the package entry points select the implementation. Keep the same public vocabulary and result semantics where possible. If one native API already covers both environments, share the implementation directly.

Run the same consumer task in both targets. Inspect the browser build for server dependencies and the server import for assumptions about a DOM. Check that overrides, events and cancellation work through the public entry points.

## Command line

For a visible wait, tell an interactive user what is happening. Use the existing progress facilities. Stop the indicator on success, failure and interruption. Avoid flicker on short work. Keep progress out of machine-readable output. Verify the command in a terminal and a pipe, including a failure and the next step a user can take.
