# Who maintains the other interface?

Use what a consumer can install, configure and call. Check the release's actual dependency versions. For an npm packaging change, install the packed archive in an empty consumer project and import its public exports. Check that the normal project command also works from a clean checkout.

## Choose a real integration

- Supplying a list of candidates to a public selector is ordinary input. It can prove selection. Testing discovery requires the actual catalog.
- Two instances of the shipped client and server communicating over a real transport exercise the package. A handwritten endpoint that answers for another service cannot tell you when that service changes.
- Use a service's supported sandbox or emulator where it implements the promised behavior. For an independent emulator, verify which versions and operations it covers and how its maintainers check compatibility. Use the service for gaps. Identify which one ran.
- Never substitute recorded replies, patched SDK methods, fake executables, in-memory copies of external services or no-op transports. Moving a mock into another package leaves the maintenance problem intact.

## Make the case portable

Use the configuration that a consumer uses. Each contributor supplies their own credentials and endpoint. CI supplies its own. State prerequisites, network access, costs and side effects before the run. Use authorized test resources. Keep secrets out of code, logs and reports.

Create data through the public API when possible. Otherwise state what the account must contain. Check required input exists before iterating. Compare a stable resource with the service's own public view or a value from the actual creation step. A catalog can list a model the account cannot use.

A missing credential leaves the case unverified. Identify how to supply it. Do not silently skip the case outside CI or claim a live result from an offline run. If ordinary users cannot configure the integration, trace the missing project setup or public extension point. Take a real caller's need to writing-code. Treat a new emulator as a separate project decision.
