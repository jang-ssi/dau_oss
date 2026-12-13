export declare function fnv1a(input: string): number
export declare function bucket(key: string, userId: string): number
export declare function inRollout(key: string, userId: string, percent: number): boolean
export declare function assignVariant(
  experiment: string,
  userId: string,
  variants?: string[],
  weights?: number[],
): string
