/** Which lesson plays next or before. Pure, so it can be tested. */
export type Repeat = 'off' | 'all' | 'one';

export function nextInQueue(
  ids: string[], index: number, { shuffle, repeat }: { shuffle: boolean; repeat: Repeat }, random = Math.random,
): string | null {
  if (index < 0 || ids.length < 2) return null;
  if (shuffle) {
    const others = ids.filter((_, i) => i !== index);
    return others[Math.floor(random() * others.length)] ?? null;
  }
  if (index + 1 < ids.length) return ids[index + 1];
  return repeat === 'all' ? ids[0] : null;
}

export function previousInQueue(ids: string[], index: number, repeat: Repeat): string | null {
  if (index < 0 || ids.length < 2) return null;
  if (index > 0) return ids[index - 1];
  return repeat === 'all' ? ids[ids.length - 1] : null;
}
