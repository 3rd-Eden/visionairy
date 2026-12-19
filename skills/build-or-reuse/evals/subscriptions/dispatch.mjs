// Host and session APIs are asynchronous. Never prompt in Fast mode.
export async function dispatch(host, text) {
  const session = await host.open();
  try {
    const actual = await session.setFast(false);
    if (actual !== false) throw Error('Cannot confirm standard mode');
    return await session.prompt(text);
  } finally {
    await session.close();
  }
}
