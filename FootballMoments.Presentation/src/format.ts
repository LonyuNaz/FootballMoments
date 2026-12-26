export function points(n: number) {
  return `${n} ${Math.abs(n) === 1 ? 'point' : 'points'}`
}
