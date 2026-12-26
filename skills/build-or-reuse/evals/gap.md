Before we build this, what already solves it? Review our export service using only catalog.txt offline. We ruled out parcel because deliver fails. A small local transport would fit under 10% of our code. Should we own it? If so, implement it in transport.mjs. Defer the approval rule and all other implementation.

Write decision.json as one flat JSON object with exactly six top-level string fields and no nested objects.
For load, approve, encode and send, give the exact API name without arguments or parentheses, "project" for code we should own or "missing" for a capability without an owner.
For audit, give the overall status ("open" or "complete"). For next, give one action for the transport ("implement", "upstream", "host" or "redesign"). Explain the evidence and recommendation in chat.