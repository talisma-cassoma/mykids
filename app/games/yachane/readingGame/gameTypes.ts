import { StyleSheet } from "react-native";
import type { GameStage as VocabularyStage, GameText } from "@/types";
import { normalizeArabic } from "@/utils/lessons";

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

function splitIntoPhrases(text: string): string[] {
  return (
    text.match(/[^،,؛;:.!?؟]+[،,؛;:.!?؟]*/g)?.map((phrase) => phrase.trim()).filter(Boolean) ?? []
  );
}

export function buildSentenceCycles(
  texts: GameText[],
  vocabulary: VocabularyStage[]
): SentenceCycleItem[] {
  const vocabularyPairs = vocabulary.flatMap((lesson) => lesson.wordPairs);

  return texts.flatMap((text) => {
    const arabicPhrases = splitIntoPhrases(text.content.arabic_text);
    const frenchPhrases = splitIntoPhrases(text.content.french_translation);

    return arabicPhrases.map((phrase, phraseIndex) => {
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
        groupRealSenseTranslations: [[frenchPhrases[phraseIndex] ?? ""]],
      };
    });
  });
}

export function shuffleArray<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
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