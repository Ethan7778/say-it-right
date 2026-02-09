const threatPatterns: RegExp[] = [
  /\b(kill|hurt|harm|attack|ruin|destroy)\b/i,
  /\b(threaten|blackmail|extort)\b/i,
  /\b(make\s+you\s+pay)\b/i,
  /\bI\s+will\s+find\s+you\b/i
];

const insultPatterns: RegExp[] = [
  /\b(idiot|moron|stupid|pathetic)\b/i,
  /\b(trash|garbage|loser)\b/i,
  /\b(hate\s+you|you\s+suck)\b/i
];

export function detectThreatOrInsult(message: string): boolean {
  const normalized = message.trim();
  if (!normalized) {
    return false;
  }

  const patterns = [...threatPatterns, ...insultPatterns];
  return patterns.some((pattern) => pattern.test(normalized));
}
