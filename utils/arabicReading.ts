export const ARABIC_SENTENCES = [
  "هَذَا كِتَابٌ جَدِيدٌ",
  "أَنَا أُحِبُّ قِرَاءَةَ الْكُتُبِ",
];

export const ARABIC_READING_MATCH_THRESHOLD = 0.85;

export function normalizeArabicText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/ـ/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
}

export function getTextSimilarity(left: string, right: string): number {
  const first = normalizeArabicText(left);
  const second = normalizeArabicText(right);

  if (!first || !second) return 0;
  if (first === second) return 1;

  let previousRow = Array.from({ length: second.length + 1 }, (_, index) =>
    index
  );

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    const currentRow = [firstIndex];

    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      const substitutionCost =
        first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1;

      currentRow[secondIndex] = Math.min(
        currentRow[secondIndex - 1] + 1,
        previousRow[secondIndex] + 1,
        previousRow[secondIndex - 1] + substitutionCost
      );
    }

    previousRow = currentRow;
  }

  return 1 - previousRow[second.length] / Math.max(first.length, second.length);
}

export function isArabicSentenceMatch(
  expected: string,
  recognized: string,
  threshold = ARABIC_READING_MATCH_THRESHOLD
): boolean {
  return getTextSimilarity(expected, recognized) >= threshold;
}
