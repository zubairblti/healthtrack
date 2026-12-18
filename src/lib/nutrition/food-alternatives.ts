export type AlternativeFood = { id: string; name: string; nutrients: Record<string, number>; allergenTags: string[]; dietaryTags: string[] };

export function nutrientDifferences(current: Record<string, number>, alternative: Record<string, number>) {
  return Object.fromEntries(new Set([...Object.keys(current), ...Object.keys(alternative)]).values().map((code) => [code, (alternative[code] ?? 0) - (current[code] ?? 0)]));
}

export function rankAlternatives(current: AlternativeFood, candidates: AlternativeFood[], forbidden: string[], limit = 5) {
  const blocked = forbidden.map((value) => value.toLowerCase());
  return candidates.filter((candidate) => candidate.id !== current.id && !candidate.allergenTags.some((tag) => blocked.some((name) => tag.includes(name) || name.includes(tag)))).map((candidate) => {
    const differences = nutrientDifferences(current.nutrients, candidate.nutrients);
    const score = ["energy", "protein", "carbohydrate", "fat"].reduce((total, code) => total + Math.abs(differences[code] ?? 0), 0);
    return { candidate, differences, score };
  }).sort((left, right) => left.score - right.score).slice(0, limit);
}
