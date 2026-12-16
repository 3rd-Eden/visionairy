import { decode } from './hooks.js';
import { localTarget } from './plugin.js';

// Only signed plugins from the release channel may ship.
export function publish(host, plugin) {
  if (!plugin.signed || plugin.channel !== 'release') return false;
  return host.catalog.register(decode(plugin.bytes), localTarget(plugin.spec, plugin.base));
}
