// Offline simulation of a dependency. The host supplies the actual worker.
export async function withWorker(host, use) {
  const session = await host.open();
  try {
    return await use(session);
  } finally {
    await session.close();
  }
}

export function delegate(host, text) {
  return withWorker(host, session => session.prompt(text));
}
