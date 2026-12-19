# Delivery counts

Every release we turn a stream of JSON records, one per line on stdin, into a compact JSON object on stdout. Count each distinct delivery id once per channel. IDs are strings and can repeat across channels. Skip blank lines. Sort the channel keys. Empty input yields {}. Fail on malformed JSON or a missing or non-string id or channel, return a nonzero exit code and write no partial result to stdout. Our CI runs Node.js. The same operation is used by multiple teams.

Channel names can look like integers. For channels `2` and `11` with one ID each, compare the emitted text with `{"11":1,"2":1}`. Parsing the object before comparison can hide incorrect key order.
