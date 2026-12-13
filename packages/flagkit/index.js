/** FNV-1a 32bit 해시 */
export function fnv1a(input) {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

/** key와 userId로 0~99 버킷을 결정적으로 계산한다. */
export function bucket(key, userId) {
  return fnv1a(`${key}:${userId}`) % 100
}

/** 롤아웃 비율(0~100)에 사용자가 포함되는지 */
export function inRollout(key, userId, percent) {
  return bucket(key, userId) < percent
}

/** 가중치 배열로 variant를 고른다. 같은 사용자는 항상 같은 variant. */
export function assignVariant(experiment, userId, variants = ['A', 'B'], weights) {
  const w = weights ?? variants.map(() => 100 / variants.length)
  const b = bucket(experiment, userId)
  let acc = 0
  for (let i = 0; i < variants.length; i++) {
    acc += w[i]
    if (b < acc) return variants[i]
  }
  return variants[variants.length - 1]
}
