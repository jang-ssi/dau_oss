/** FNV-1a 32bit 해시. 같은 입력은 항상 같은 값을 돌려준다. */
export function fnv1a(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

/** key와 userId로 0~99 버킷을 계산한다. */
export function bucketOf(key: string, userId: string): number {
  return fnv1a(`${key}:${userId}`) % 100
}
