// This version also changes the title and arguments intended for the child process.
/** Upgrade a saved job with a deliberately overbroad rule. */
export function forward(argv) {
  return argv.map(token => (token === '--follow' ? '--watch' : token));
}

/** Downgrade a saved job with the same defect. */
export function reverse(argv) {
  return argv.map(token => (token === '--watch' ? '--follow' : token));
}
