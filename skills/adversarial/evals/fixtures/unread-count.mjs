// Return the number of messages that still need to be read.
export function unreadCount(messages) {
  return messages.filter(message => message.read).length;
}
