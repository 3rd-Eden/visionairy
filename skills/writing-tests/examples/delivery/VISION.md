The receiver must get each number in order, including a final zero. The sender chooses the values. The package owns delivery until the channel closes.

Import open from channel.mjs as a named export. Each call returns an independent channel. Call write(number) for each message. Call end(number) to send the last message and close. Call end() to close without another message. Await received for the complete array of delivered numbers.

Use Node.js 24 and node --test. No external service or installation is required.
