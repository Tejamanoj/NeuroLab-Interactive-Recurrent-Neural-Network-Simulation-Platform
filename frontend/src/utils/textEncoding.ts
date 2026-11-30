export function encodeTokenToScalar(token: string): number {
  let hash = 0
  for (let i = 0; i < token.length; i++) {
    hash = (hash * 31 + token.charCodeAt(i)) % 1000
  }
  return Number((hash / 500 - 1).toFixed(2))
}

export function tokenizeAndEncode(
  raw: string,
  granularity: 'word' | 'char',
  limit = 10
): Array<{ token: string; value: number }> {
  const tokens =
    granularity === 'word'
      ? raw.trim().split(/\s+/).filter(Boolean).slice(0, limit)
      : raw.replace(/\s+/g, ' ').trim().split('').slice(0, limit)

  return tokens.map((token) => ({
    token,
    value: encodeTokenToScalar(token),
  }))
}
