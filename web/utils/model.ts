export function isLikelyModel(value: string): boolean {
  return /^~?[a-z0-9][a-z0-9._-]{0,63}\/[a-z0-9][a-z0-9._:-]{0,127}$/i.test(value.trim())
}
