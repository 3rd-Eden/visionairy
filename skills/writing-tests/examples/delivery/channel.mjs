import { MessageChannel } from 'node:worker_threads';

/**
 * Open a local channel. Await received after the sender calls end.
 * @returns {{write: (value: number) => void, end: (value?: number) => void, received: Promise<number[]>}}
 */
export function open() {
  const { port1: sender, port2: receiver } = new MessageChannel();
  const messages = [];

  const received = new Promise(function collect(resolve, reject) {
    receiver.on('message', function receive(value) {
      messages.push(value);
    });
    receiver.once('messageerror', reject);
    receiver.once('close', function closed() {
      resolve(messages);
    });
  });

  return {
    received,
    write(value) {
      sender.postMessage(value);
    },
    end(value) {
      if (value !== undefined) sender.postMessage(value);
      sender.close();
    }
  };
}
