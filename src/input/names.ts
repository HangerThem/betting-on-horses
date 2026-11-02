/** Names to pick without a keyboard: A on a seat's name goes to the next one. */
export const JOCKEY_NAMES = [
  'Hanka',
  'Ota',
  'Jiří',
  'Lenka',
  'Pavel',
  'Zdena',
  'Vojta',
  'Marta',
  'Rudolf',
  'Alena',
]

export function nextName(current: string): string {
  return JOCKEY_NAMES[(JOCKEY_NAMES.indexOf(current) + 1) % JOCKEY_NAMES.length]
}
