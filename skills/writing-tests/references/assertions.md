# What must the caller be able to do next?

Start with the smallest example that distinguishes the promised result from a plausible mistake. Choose the expected result independently of private lookup tables, helpers and snapshots of the current output.

## Who chose the value?

- The caller supplied an ID. Check that the operation preserved it where promised.
- The service generated an ID. Check the promised type and format. Retrieve the resource with that ID and check its contents. To check uniqueness, create two different resources and retrieve both.
- The package normalized a name for comparison. Check the match and the original spelling needed for the next request.
- A response permits extension. Check the fields, types and meaningful omissions the consumer relies on. For a closed result, compare the complete value.

## Pick the variation that matters

With eleven peers and the local node, six votes tie and seven form a majority. Five and seven alone permit a broken implementation that accepts six. Add the tie to the same example.

If a stream promises a final value, send a different value first. After the receiver finishes, compare the entire sequence. A successful send, the first message or a count of two can each hide a loss or substitution. When transports are interchangeable, run that example with each supported transport. Keep transport-specific options in their own cases.

Check defaults and supported argument forms where they change the caller's work. Test an override beside a call outside its scope. Avoid a matrix of meaningless combinations.

## Make the example useful

Name the behavior in the caller's vocabulary. Keep setup, the public operation and its consequences visible together. Use named functions and whitespace to separate intentions. Give each row of a table enough context to identify a failure. Keep the input and expected answer easy to copy.

One assertion can be enough. Ten assertions about one exchange can also be enough. Split the example when the second decision needs a different setup or one failure would hide an independent remedy.
