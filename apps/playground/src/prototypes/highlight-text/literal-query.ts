export function literalQuery(query: string): RegExp {
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(escaped, 'giu');
}
