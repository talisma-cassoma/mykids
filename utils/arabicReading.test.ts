import {
  getTextSimilarity,
  isArabicSentenceMatch,
  normalizeArabicText,
} from "./arabicReading";

describe("Arabic reading text matching", () => {
  it("removes diacritics, whitespace, and punctuation", () => {
    expect(normalizeArabicText("هَذَا، كِتَابٌ جَدِيدٌ!")).toBe("هذاكتابجديد");
  });

  it("normalizes common alef and ya variations", () => {
    expect(normalizeArabicText("أَنَا أُحِبُّ الْهُدَى")).toBe("انااحبالهدي");
  });

  it("accepts a transcript with formatting differences", () => {
    expect(
      isArabicSentenceMatch(
        "أَنَا أُحِبُّ قِرَاءَةَ الْكُتُبِ",
        "انا، أحب قراءة الكتب."
      )
    ).toBe(true);
  });

  it("does not accept an empty or unrelated transcript", () => {
    expect(isArabicSentenceMatch("هَذَا كِتَابٌ جَدِيدٌ", "")).toBe(false);
    expect(isArabicSentenceMatch("هَذَا كِتَابٌ جَدِيدٌ", "مرحبا")).toBe(false);
  });

  it("returns a normalized edit-distance similarity", () => {
    expect(getTextSimilarity("كِتَابٌ", "كتاب")).toBe(1);
    expect(getTextSimilarity("كتاب", "قلم")).toBeLessThan(0.85);
  });
});
