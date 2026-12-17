type Definition = { id: string; name: string; aliases?: unknown };

const escapePattern = (value: string) => value.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&");
const decimal = "(-?\\d{1,8}(?:\\.\\d{1,6})?)";
const unit = "([a-zA-Zµμ%][a-zA-Zµμ%/0-9^*. -]{0,20}?)";

export function findLabCandidates(text: string, definitions: Definition[]) {
  const patterns = definitions.flatMap((definition) => {
    const aliases = Array.isArray(definition.aliases)
      ? definition.aliases.filter((alias): alias is string => typeof alias === "string" && alias.length > 1)
      : [];
    const names = [definition.name, ...aliases].sort((a, b) => b.length - a.length).map(escapePattern);
    return [{ definition, pattern: new RegExp(
      `^\\s*(?:${names.join("|")})\\s*(?::|=)?\\s+${decimal}\\s+${unit}(?:\\s+${decimal}\\s*[-–]\\s*${decimal})?\\s*$`,
      "i",
    ) }];
  });
  const seen = new Set<string>();
  return text.split(/\r?\n/).flatMap((line) => {
    if (line.length > 180) return [];
    for (const { definition, pattern } of patterns) {
      const match = pattern.exec(line);
      if (!match || seen.has(definition.id)) continue;
      seen.add(definition.id);
      const [, numericValue, unit, lowerLimit, upperLimit] = match;
      return [{ definitionId: definition.id, name: definition.name, numericValue, unit: unit.trim(), lowerLimit, upperLimit }];
    }
    return [];
  }).slice(0, 24);
}
