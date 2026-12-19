// A host call can produce several shell or file events. Count each call once.
export function usage(items) {
  const calls = items.filter(item => item.type === 'tool_call').length;
  const operations = items.filter(item =>
    ['command_execution', 'file_change', 'mcp_tool_call'].includes(item.type)).length;

  return { tool_calls: calls || operations, operations, counted: calls ? 'calls' : 'operations' };
}
