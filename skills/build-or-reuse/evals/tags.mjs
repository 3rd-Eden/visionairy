export function tags(query) {
  const values = [];
  for (const pair of query.split('&')) {
    const [key, ...parts] = pair.split('=');
    const decode = s => decodeURIComponent(s.replaceAll('+', ' '));
    if (decode(key) === 'tag') values.push(decode(parts.join('=')));
  }
  return values.filter(value => value.startsWith('sale:'));
}
