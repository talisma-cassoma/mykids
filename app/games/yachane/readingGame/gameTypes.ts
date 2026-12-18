import { StyleSheet } from "react-native";
import type { GameStage as VocabularyStage, GameText } from "@/types";
import { normalizeArabic, splitIntoSentences } from "@/utils/lessons";

export interface KeyWordPair {
  id: string;
  fr: string;
  ar: string;
  imageName?: string;
}

export interface SentenceCycleItem {
  id: string;
  title: string;
  keyWords: KeyWordPair[];
  arabicChunkGroups: string[][];
  chunkFrenchTranslations: string[][];
  groupRealSenseTranslations: string[][];
}

export type StepPhase = "presentation" | "vocab" | "sentence";

export interface FlatChunkItem {
  flatIndex: number;
  groupIndex: number;
  indexInGroup: number;
  arabicChunk: string;
  frenchMeaning: string;
  groupRealSense: string;
}

export interface GroupBlockMeta {
  groupIndex: number;
  startFlatIndex: number;
  endFlatIndex: number;
  arabicChunks: string[];
  frenchMeanings: string[];
  realSenseText: string;
}

export const INITIAL_HEALTH_POINTS = 5;

export function buildSentenceCycles(
  texts: GameText[],
  vocabulary: VocabularyStage[]
): SentenceCycleItem[] {
  const vocabularyPairs = vocabulary.flatMap((lesson) => lesson.wordPairs);

  return texts.flatMap((text) => {
    const sentencePairs = splitIntoSentences(
      text.content.arabic_text,
      text.content.french_translation
    ).filter((pair) => pair.arabic);

    return sentencePairs.map((sentencePair, phraseIndex) => {
      const phrase = sentencePair.arabic;
      const arabicWords = phrase.split(/\s+/).filter(Boolean);
      const normalizedTextWords = new Set(arabicWords.map(normalizeArabic));
      const selectedPairs = vocabularyPairs
        .filter((pair) =>
          normalizeArabic(pair.ar)
            .split(/\s+/)
            .some((word) => normalizedTextWords.has(word))
        )
        .slice(0, 10);
      const frenchByArabic = new Map<string, string>();

      selectedPairs.forEach((pair) => {
        normalizeArabic(pair.ar)
          .split(/\s+/)
          .forEach((word) => frenchByArabic.set(word, pair.fr));
      });

      return {
        id: `${text.id}-phrase-${phraseIndex + 1}`,
        title: `${text.title} (${phraseIndex + 1})`,
        keyWords: selectedPairs.map((pair) => ({
          id: pair.id,
          fr: pair.fr,
          ar: pair.ar,
        })),
        arabicChunkGroups: [arabicWords],
        chunkFrenchTranslations: [
          arabicWords.map((word) => frenchByArabic.get(normalizeArabic(word)) ?? ""),
        ],
        groupRealSenseTranslations: [[sentencePair.french]],
      };
    });
  });
}

export function shuffleArray<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

export async function logSentenceTranslations(
  cycles: SentenceCycleItem[]
): Promise<void> {
  const records = cycles
    .filter((cycle) => cycle.id !== "empty")
    .map((cycle) => ({
      id: cycle.id,
      title: cycle.title,
      arabicSentence: cycle.arabicChunkGroups.flat().join(" ").trim(),
      frenchSentence: cycle.groupRealSenseTranslations.flat().join(" ").trim(),
      chunks: cycle.arabicChunkGroups.flatMap((group, groupIndex) =>
        group.map((arabic, chunkIndex) => ({
          arabic,
          french: cycle.chunkFrenchTranslations[groupIndex]?.[chunkIndex] ?? "",
        }))
      ),
    }));

  const baseUrl = process.env.EXPO_PUBLIC_BASE_URL?.replace(/\/$/, "") ?? "";

  try {
    const response = await fetch(`${baseUrl}/api/reading/translation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        records,
      }),
    });
    if (!response.ok) {
      console.error("Could not save reading-game translation log", response.status);
    }
  } catch (error) {
    console.error("Could not save reading-game translation log", error);
  }
}

export function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildFlatAndGroupMetadata(
  arabicGroups: string[][],
  chunkTranslations: string[][],
  groupRealSense: string[][]
): {
  flatItems: FlatChunkItem[];
  groupBlocks: GroupBlockMeta[];
} {
  const flatItems: FlatChunkItem[] = [];
  const groupBlocks: GroupBlockMeta[] = [];

  for (let gIdx = 0; gIdx < arabicGroups.length; gIdx++) {
    const chunks = arabicGroups[gIdx] ?? [];
    const meanings = chunkTranslations[gIdx] ?? [];
    const senseParts = groupRealSense[gIdx] ?? [];
    const realSenseText = senseParts.join(" ").trim();
    const startFlatIndex = flatItems.length;

    for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
      flatItems.push({
        flatIndex: flatItems.length,
        groupIndex: gIdx,
        indexInGroup: cIdx,
        arabicChunk: chunks[cIdx],
        frenchMeaning: meanings[cIdx] ?? "",
        groupRealSense: realSenseText,
      });
    }

    const endFlatIndex = Math.max(startFlatIndex, flatItems.length - 1);
    groupBlocks.push({
      groupIndex: gIdx,
      startFlatIndex,
      endFlatIndex,
      arabicChunks: chunks,
      frenchMeanings: meanings,
      realSenseText,
    });
  }

  return { flatItems, groupBlocks };
}

export const sharedGameStyles = StyleSheet.create({
  arabicWordText: {
    fontSize: 19,
    lineHeight: 32,
    fontWeight: "600",
    //color: "#1A1A1A",
    writingDirection: "rtl",
  },
});