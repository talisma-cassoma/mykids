import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { IconChevronRight, IconVolume } from "@tabler/icons-react-native";
import Animated, {
  useAnimatedRef,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { DropProvider, Draggable, Droppable } from "react-native-reanimated-dnd";

import { SvgAsset } from "@/components/SvgAssets";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useYachane } from "@/context/YachaneContext";
import { useSpeech } from "@/utils/lessons";
import {
  GroupBlockMeta,
  SentenceCycleItem,
  buildFlatAndGroupMetadata,
  sharedGameStyles,
  shuffleArray,
  waitMs,
} from "./gameTypes";

const LEGEND_MS_PER_CHAR = 52;
const LEGEND_MIN_CHUNK_MS = 320;
const TYPING_CHAR_MS = 32;
const INTRO_TYPING_CHAR_MS = 36;
const INTRO_SPOKEN_MESSAGE =
  "Maintenant écrivons la phrase : tu peux organiser la phrase";
const INTRO_DISPLAY_TEXT =
  "Maintenant écrivons la phrase :\ntu peux organiser la phrase";

interface SlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WordChipProps {
  word: string;
  isError: boolean;
  isDragDisabled: boolean;
  isDraggingFlag: SharedValue<boolean>;
  dragBoundsRef: React.RefObject<View | Animated.View | null>;
  isTablet: boolean;
  onDragStartWord: (word: string) => void;
  onDragEndWord: () => void;
}

const DraggableArabicWord = ({
  word,
  isError,
  isDragDisabled,
  isDraggingFlag,
  dragBoundsRef,
  isTablet,
  onDragStartWord,
  onDragEndWord,
}: WordChipProps) => {
  return (
    <Draggable
      data={word}
      dragDisabled={isDragDisabled}
      dragBoundsRef={dragBoundsRef as React.RefObject<View | Animated.View>}
      collisionAlgorithm="center"
      onDragStart={() => {
        if (isDragDisabled) return;
        isDraggingFlag.value = true;
        onDragStartWord(word);
      }}
      onDragEnd={() => {
        isDraggingFlag.value = false;
        onDragEndWord();
      }}
    >
      <View
        style={[
          styles.wordPill,
          isTablet && styles.wordPillTablet,
          isError && styles.wordPillError,
          isDragDisabled && styles.wordPillLocked,
        ]}
      >
        <ThemedText
          style={[
            sharedGameStyles.arabicWordText,
            isTablet && styles.arabicWordTextTablet,
            isError && styles.arabicWordTextError,
          ]}
        >
          {word}
        </ThemedText>
      </View>
    </Draggable>
  );
};

interface SentenceBuilderStepProps {
  cycle: SentenceCycleItem;
  onMistake: () => void;
  onSentenceCompleted: () => void;
  onInteractionLockChange: (isLocked: boolean) => void;
}

export function SentenceBuilderStep({
  cycle,
  onMistake,
  onSentenceCompleted,
  onInteractionLockChange,
}: SentenceBuilderStepProps) {
  const { mode } = useYachane();
  const { speak, stop } = useSpeech();
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;
  const introMascotSize = isTablet ? 210 : 155;
  const activeMascotSize = isTablet ? 185 : 130;

  const { flatItems, groupBlocks } = useMemo(
    () =>
      buildFlatAndGroupMetadata(
        cycle.arabicChunkGroups,
        cycle.chunkFrenchTranslations,
        cycle.groupRealSenseTranslations
      ),
    [cycle]
  );

  const fullArabicSentence = useMemo(
    () => flatItems.map((item) => item.arabicChunk).join(" "),
    [flatItems]
  );

  const [hasAcceptedIntro, setHasAcceptedIntro] = useState<boolean>(false);
  const [typedIntroText, setTypedIntroText] = useState<string>("");

  const [availableWords, setAvailableWords] = useState<string[]>(() =>
    shuffleArray(flatItems.map((item) => item.arabicChunk))
  );
  const [placedBySlot, setPlacedBySlot] = useState<Record<number, string>>({});
  const [completedRealSenseByGroup, setCompletedRealSenseByGroup] = useState<
    Record<number, string>
  >({});
  const [resetVersions, setResetVersions] = useState<Record<string, number>>({});
  const [wrongWords, setWrongWords] = useState<Record<string, boolean>>({});
  const [activeDragWord, setActiveDragWord] = useState<string | null>(null);
  const [hoveredSlotIndex, setHoveredSlotIndex] = useState<number | null>(null);
  const [slotRects, setSlotRects] = useState<Record<number, SlotRect>>({});
  const [hasFinishedSentence, setHasFinishedSentence] = useState<boolean>(false);

  const [isSpeakingChunk, setIsSpeakingChunk] = useState<boolean>(false);
  const [isTypingRealSense, setIsTypingRealSense] = useState<boolean>(false);
  const [legendArabic, setLegendArabic] = useState<string | null>(null);
  const [legendFrench, setLegendFrench] = useState<string | null>(null);

  const isDragLocked = !hasAcceptedIntro || isSpeakingChunk || isTypingRealSense;

  const sentenceContainerRef = useRef<View | null>(null);
  const wrongFeedbackTimeoutsRef = useRef<
    Record<string, ReturnType<typeof setTimeout>>
  >({});
  const introRunIdRef = useRef<number>(0);
  const speechRunIdRef = useRef<number>(0);
  const typingRunIdRef = useRef<number>(0);
  const lastSpokenGroupRef = useRef<number>(-1);
  const typedGroupsRef = useRef<Set<number>>(new Set());
  const dragBoundsRef = useAnimatedRef<View>();
  const isDraggingFlag = useSharedValue(false);

  useEffect(() => {
    onInteractionLockChange(isDragLocked);
  }, [isDragLocked, onInteractionLockChange]);

  useEffect(() => {
    introRunIdRef.current += 1;
    speechRunIdRef.current += 1;
    typingRunIdRef.current += 1;
    stop();

    const isEmpty = flatItems.length === 0;
    setHasAcceptedIntro(isEmpty);
    setTypedIntroText("");

    setIsSpeakingChunk(false);
    setIsTypingRealSense(false);
    setLegendArabic(null);
    setLegendFrench(null);

    setAvailableWords(shuffleArray(flatItems.map((item) => item.arabicChunk)));
    setPlacedBySlot({});
    setCompletedRealSenseByGroup({});
    setResetVersions({});
    setWrongWords({});
    setActiveDragWord(null);
    setHoveredSlotIndex(null);
    setHasFinishedSentence(false);
    lastSpokenGroupRef.current = -1;
    typedGroupsRef.current.clear();
  }, [flatItems, stop]);

  useEffect(() => {
    return () => {
      introRunIdRef.current += 1;
      speechRunIdRef.current += 1;
      typingRunIdRef.current += 1;
      stop();
      Object.values(wrongFeedbackTimeoutsRef.current).forEach((timerId) => {
        clearTimeout(timerId);
      });
    };
  }, [stop]);

  useEffect(() => {
    if (hasAcceptedIntro || flatItems.length === 0) return;

    const runId = ++introRunIdRef.current;
    const introLegend = legendFrench ?? "";
    setTypedIntroText("");
    void speak(`${INTRO_SPOKEN_MESSAGE} : ${introLegend}`, "fr-FR").catch(() => {});

    void (async () => {
      let current = "";
      for (let i = 0; i < introLegend.length; i++) {
        if (introRunIdRef.current !== runId) return;
        current += introLegend[i];
        setTypedIntroText(current);
        await waitMs(INTRO_TYPING_CHAR_MS);
      }
    })();

    return () => {
      if (introRunIdRef.current === runId) {
        introRunIdRef.current += 1;
      }
    };
  }, [hasAcceptedIntro, flatItems.length, speak]);

  const handleConfirmIntro = useCallback(() => {
    introRunIdRef.current += 1;
    speechRunIdRef.current += 1;
    stop();
    setTypedIntroText(INTRO_DISPLAY_TEXT);
    setHasAcceptedIntro(true);
  }, [stop]);

  const currentExpectedSlotIndex = useMemo(() => {
    for (let i = 0; i < flatItems.length; i++) {
      if (!placedBySlot[i]) return i;
    }
    return flatItems.length;
  }, [flatItems.length, placedBySlot]);

  const activeGroupIndex = useMemo(() => {
    if (currentExpectedSlotIndex >= flatItems.length) {
      return Math.max(0, groupBlocks.length - 1);
    }
    const found = groupBlocks.find(
      (g) =>
        currentExpectedSlotIndex >= g.startFlatIndex &&
        currentExpectedSlotIndex <= g.endFlatIndex
    );
    return found ? found.groupIndex : Math.max(0, groupBlocks.length - 1);
  }, [currentExpectedSlotIndex, flatItems.length, groupBlocks]);

  const currentGroupBlock = groupBlocks[activeGroupIndex];

  const displayedRealSenseText = useMemo(() => {
    const typedClauses = groupBlocks
      .map((g) => completedRealSenseByGroup[g.groupIndex] ?? "")
      .filter(Boolean);

    if (typedClauses.length === 0) {
      return "...";
    }

    const joined = typedClauses.join(" ");
    return hasFinishedSentence ? joined : `${joined} ...`;
  }, [completedRealSenseByGroup, groupBlocks, hasFinishedSentence]);

  const typeGroupRealSense = useCallback(
    async (groupBlock: GroupBlockMeta) => {
      const runId = ++typingRunIdRef.current;
      const sense = groupBlock.realSenseText.trim();
      if (!sense) {
        setIsTypingRealSense(false);
        return;
      }

      setIsTypingRealSense(true);
      setActiveDragWord(null);
      setHoveredSlotIndex(null);
      isDraggingFlag.value = false;

      let typedSoFar = "";
      for (let i = 0; i < sense.length; i++) {
        if (typingRunIdRef.current !== runId) return;
        typedSoFar += sense[i];
        setCompletedRealSenseByGroup((prev) => ({
          ...prev,
          [groupBlock.groupIndex]: typedSoFar,
        }));
        await waitMs(TYPING_CHAR_MS);
      }

      if (typingRunIdRef.current === runId) {
        setIsTypingRealSense(false);
      }
    },
    [isDraggingFlag]
  );

  const speakGroupWithChunkLegends = useCallback(
    async (groupBlock: GroupBlockMeta) => {
      const runId = ++speechRunIdRef.current;
      stop();
      setActiveDragWord(null);
      setHoveredSlotIndex(null);
      isDraggingFlag.value = false;
      setIsSpeakingChunk(true);

      try {
        for (let i = 0; i < groupBlock.arabicChunks.length; i++) {
          if (speechRunIdRef.current !== runId) return;

          const chunkText = groupBlock.arabicChunks[i];
          const chunkMeaning = groupBlock.frenchMeanings[i] ?? "";

          setLegendArabic(chunkText);
          setLegendFrench(chunkMeaning || null);

          const speakPromise = speak(chunkText, "ar-SA").catch(() => {});
          const charCount = Math.max(1, chunkText.replace(/\s+/g, "").length);
          const minHoldMs = Math.max(
            LEGEND_MIN_CHUNK_MS,
            charCount * LEGEND_MS_PER_CHAR
          );

          await Promise.all([speakPromise, waitMs(minHoldMs)]);
        }
      } finally {
        if (speechRunIdRef.current === runId) {
          setLegendArabic(null);
          setLegendFrench(null);
          setIsSpeakingChunk(false);
        }
      }
    },
    [isDraggingFlag, speak, stop]
  );

  const speakFrenchFeedback = useCallback(
    async (message: string) => {
      const runId = ++speechRunIdRef.current;
      stop();
      setLegendArabic(null);
      setLegendFrench(null);
      setActiveDragWord(null);
      setHoveredSlotIndex(null);
      isDraggingFlag.value = false;
      setIsSpeakingChunk(true);

      try {
        await speak(message, "fr-FR").catch(() => {});
      } finally {
        if (speechRunIdRef.current === runId) {
          setIsSpeakingChunk(false);
        }
      }
    },
    [isDraggingFlag, speak, stop]
  );

  const speakFullArabicCompletion = useCallback(
    async (fullText: string) => {
      const runId = ++speechRunIdRef.current;
      stop();
      setLegendArabic(fullText);
      setLegendFrench(null);
      setActiveDragWord(null);
      setHoveredSlotIndex(null);
      isDraggingFlag.value = false;
      setIsSpeakingChunk(true);

      try {
        await speak(fullText, "ar-SA").catch(() => {});
      } finally {
        if (speechRunIdRef.current === runId) {
          setLegendArabic(null);
          setLegendFrench(null);
          setIsSpeakingChunk(false);
        }
      }
    },
    [isDraggingFlag, speak, stop]
  );

  const speakCurrentGroup = useCallback(async () => {
    if (
      !hasAcceptedIntro ||
      hasFinishedSentence ||
      !currentGroupBlock ||
      isTypingRealSense
    ) {
      return;
    }
    await speakGroupWithChunkLegends(currentGroupBlock);
  }, [
    currentGroupBlock,
    hasAcceptedIntro,
    hasFinishedSentence,
    isTypingRealSense,
    speakGroupWithChunkLegends,
  ]);

  useEffect(() => {
    if (
      !hasAcceptedIntro ||
      hasFinishedSentence ||
      !currentGroupBlock ||
      isTypingRealSense
    ) {
      return;
    }
    if (lastSpokenGroupRef.current === currentGroupBlock.groupIndex) return;

    lastSpokenGroupRef.current = currentGroupBlock.groupIndex;
    void speakGroupWithChunkLegends(currentGroupBlock);
  }, [
    currentGroupBlock,
    hasAcceptedIntro,
    hasFinishedSentence,
    isTypingRealSense,
    speakGroupWithChunkLegends,
  ]);

  const triggerWrongWordFeedback = useCallback((word: string) => {
    if (wrongFeedbackTimeoutsRef.current[word]) {
      clearTimeout(wrongFeedbackTimeoutsRef.current[word]);
    }

    setWrongWords((prev) => ({ ...prev, [word]: true }));
    setResetVersions((prev) => ({
      ...prev,
      [word]: (prev[word] ?? 0) + 1,
    }));

    wrongFeedbackTimeoutsRef.current[word] = setTimeout(() => {
      setWrongWords((prev) => {
        const copy = { ...prev };
        delete copy[word];
        return copy;
      });
      delete wrongFeedbackTimeoutsRef.current[word];
    }, 900);
  }, []);

  const finishSentenceStep = useCallback(async () => {
    if (hasFinishedSentence) return;
    setHasFinishedSentence(true);
    onSentenceCompleted();

    await speakFrenchFeedback("Bravo ! Phrase complétée.");
    await waitMs(180);
    await speakFullArabicCompletion(fullArabicSentence);
  }, [
    fullArabicSentence,
    hasFinishedSentence,
    onSentenceCompleted,
    speakFrenchFeedback,
    speakFullArabicCompletion,
  ]);

  const handleSlotLayout = useCallback((index: number, e: LayoutChangeEvent) => {
    const { x, y, width: w, height: h } = e.nativeEvent.layout;
    setSlotRects((prev) => ({
      ...prev,
      [index]: { x, y, width: w, height: h },
    }));
  }, []);

  const handleSentenceTouchMove = useCallback(
    (evt: { nativeEvent: { locationX: number; locationY: number } }) => {
      if (isDragLocked || !activeDragWord) {
        if (hoveredSlotIndex !== null) setHoveredSlotIndex(null);
        return;
      }

      const { locationX, locationY } = evt.nativeEvent;
      let matchedIndex: number | null = null;

      for (const [idxStr, rect] of Object.entries(slotRects)) {
        const idx = Number(idxStr);
        if (placedBySlot[idx]) continue;

        const padX = 10;
        const padY = 14;
        if (
          locationX >= rect.x - padX &&
          locationX <= rect.x + rect.width + padX &&
          locationY >= rect.y - padY &&
          locationY <= rect.y + rect.height + padY
        ) {
          matchedIndex = idx;
          break;
        }
      }

      setHoveredSlotIndex(matchedIndex);
    },
    [activeDragWord, hoveredSlotIndex, isDragLocked, placedBySlot, slotRects]
  );

  const handleDropOnSlot = useCallback(
    (draggedWord: string, targetSlotIndex: number) => {
      isDraggingFlag.value = false;
      setActiveDragWord(null);
      setHoveredSlotIndex(null);

      if (!hasAcceptedIntro || hasFinishedSentence) {
        setResetVersions((prev) => ({
          ...prev,
          [draggedWord]: (prev[draggedWord] ?? 0) + 1,
        }));
        return;
      }

      if (placedBySlot[targetSlotIndex]) return;

      const activeSlotIndex =
        targetSlotIndex < flatItems.length
          ? targetSlotIndex
          : currentExpectedSlotIndex;
      const expectedItem = flatItems[activeSlotIndex];
      const isCorrect = expectedItem && draggedWord === expectedItem.arabicChunk;

      if (isCorrect) {
        const nextPlaced = {
          ...placedBySlot,
          [activeSlotIndex]: draggedWord,
        };
        setPlacedBySlot(nextPlaced);
        setAvailableWords((prev) => prev.filter((item) => item !== draggedWord));

        const groupBlock = groupBlocks[expectedItem.groupIndex];
        const isGroupComplete = groupBlock
          ? Array.from(
              {
                length:
                  groupBlock.endFlatIndex - groupBlock.startFlatIndex + 1,
              },
              (_, offset) => groupBlock.startFlatIndex + offset
            ).every((slotIdx) => Boolean(nextPlaced[slotIdx]))
          : false;

        const isEntireSentenceComplete =
          Object.keys(nextPlaced).length >= flatItems.length;

        if (
          isGroupComplete &&
          groupBlock &&
          !typedGroupsRef.current.has(groupBlock.groupIndex)
        ) {
          typedGroupsRef.current.add(groupBlock.groupIndex);
          void (async () => {
            await typeGroupRealSense(groupBlock);
            if (isEntireSentenceComplete) {
              await finishSentenceStep();
            }
          })();
        } else if (isEntireSentenceComplete) {
          void finishSentenceStep();
        }
      } else {
        const expectedFlatItem = flatItems[currentExpectedSlotIndex];
        const translation = expectedFlatItem?.frenchMeaning ?? "";
        const hintMessage = translation
          ? `Faux, trouve le mot ${translation}`
          : "Faux";

        onMistake();
        triggerWrongWordFeedback(draggedWord);
        void speakFrenchFeedback(hintMessage);
      }
    },
    [
      currentExpectedSlotIndex,
      finishSentenceStep,
      flatItems,
      groupBlocks,
      hasAcceptedIntro,
      hasFinishedSentence,
      isDraggingFlag,
      onMistake,
      placedBySlot,
      speakFrenchFeedback,
      triggerWrongWordFeedback,
      typeGroupRealSense,
    ]
  );

  const handleRemovePlacedWord = useCallback(
    (slotIndex: number) => {
      if (!hasAcceptedIntro || hasFinishedSentence || isTypingRealSense) return;
      const wordToReturn = placedBySlot[slotIndex];
      if (!wordToReturn) return;

      typingRunIdRef.current += 1;
      setIsTypingRealSense(false);
      typedGroupsRef.current.clear();
      setCompletedRealSenseByGroup({});

      const nextPlaced = { ...placedBySlot };
      delete nextPlaced[slotIndex];

      let nextExpected = flatItems.length;
      for (let i = 0; i < flatItems.length; i++) {
        if (!nextPlaced[i]) {
          nextExpected = i;
          break;
        }
      }
      const nextGroup = groupBlocks.find(
        (g) => nextExpected >= g.startFlatIndex && nextExpected <= g.endFlatIndex
      );
      if (nextGroup && nextGroup.groupIndex < lastSpokenGroupRef.current) {
        lastSpokenGroupRef.current = nextGroup.groupIndex;
      }

      setPlacedBySlot(nextPlaced);
      setAvailableWords((prev) =>
        prev.includes(wordToReturn) ? prev : [...prev, wordToReturn]
      );
      setResetVersions((prev) => ({
        ...prev,
        [wordToReturn]: (prev[wordToReturn] ?? 0) + 1,
      }));
    },
    [
      flatItems.length,
      groupBlocks,
      hasAcceptedIntro,
      hasFinishedSentence,
      isTypingRealSense,
      placedBySlot,
    ]
  );

  if (flatItems.length === 0) return null;

  if (!hasAcceptedIntro) {
    return (
      <View style={styles.introStage}>
        <View style={styles.introRow}>
          <View style={styles.introTextColumn}>
            <ThemedText style={styles.introText}>{typedIntroText}</ThemedText>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleConfirmIntro}
              style={styles.advanceButton}
            >
              <ThemedText style={styles.advanceButtonText}>
                D&apos;accord
              </ThemedText>
              <IconChevronRight size={18} color="#FFFFFF" strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <View style={styles.mascotBox}>
            <SvgAsset
              name="DinoBoyIdleSvg"
              width={introMascotSize}
              height={introMascotSize}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <DropProvider>
      <View ref={dragBoundsRef} collapsable={false} style={styles.gameBody}>
        {/* Cabeçalho com botão de áudio e instrução */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={isDragLocked}
            onPress={() => void speakCurrentGroup()}
            style={[
              styles.recouterButton,
              isDragLocked && styles.recouterButtonDisabled,
            ]}
          >
            <IconVolume size={26} color={Colors[mode].text} strokeWidth={1.8} />
            <ThemedText style={styles.recouterText}>recouter</ThemedText>
          </TouchableOpacity>

          <ThemedText style={styles.instructionText}>
            reorgainsez la phrase
          </ThemedText>
        </View>

        {/* Área principal lado a lado: Drag & Drop à esquerda + DinoBoyIndicatingSvg à direita */}
        <View style={styles.splitStageRow}>
          <View style={styles.dndColumn}>
            <View style={styles.legendContainer}>
              {legendArabic ? (
                <View style={styles.legendPill}>
                  <ThemedText style={styles.legendArabicText}>
                    {legendArabic}
                  </ThemedText>
                  {legendFrench ? (
                    <ThemedText style={styles.legendFrenchSubtext}>
                      {legendFrench}
                    </ThemedText>
                  ) : null}
                </View>
              ) : null}
            </View>

            <View style={styles.translationBuilderCard}>
              <ThemedText style={styles.translationBuilderLabel}>
                Sens de la phrase
              </ThemedText>
              <ThemedText style={styles.translationBuilderText}>
                {displayedRealSenseText}
              </ThemedText>
            </View>

            <View
              ref={sentenceContainerRef}
              onTouchMove={handleSentenceTouchMove}
              style={styles.sentenceDropArea}
            >
              {flatItems.map((item) => {
                const index = item.flatIndex;
                const placedWord = placedBySlot[index];
                const isFilled = Boolean(placedWord);
                const isHovered =
                  !isDragLocked && hoveredSlotIndex === index && !isFilled;
                const isCurrentSlot =
                  index === currentExpectedSlotIndex && !hasFinishedSentence;

                return (
                  <Droppable
                    key={`arabic-slot-${cycle.id}-${index}`}
                    droppableId={`arabic-slot-${index}`}
                    capacity={1}
                    dropDisabled={isFilled || hasFinishedSentence || isDragLocked}
                    dropAlignment="center"
                    onDrop={(dragged: string) =>
                      handleDropOnSlot(String(dragged), index)
                    }
                    style={[
                      styles.targetSlotDroppable,
                      isHovered && styles.targetSlotHovered,
                    ]}
                  >
                    <Pressable
                      onLayout={(e) => handleSlotLayout(index, e)}
                      onPress={() => {
                        if (isFilled) {
                          handleRemovePlacedWord(index);
                        } else if (!isDragLocked) {
                          void speakGroupWithChunkLegends({
                            groupIndex: item.groupIndex,
                            startFlatIndex: index,
                            endFlatIndex: index,
                            arabicChunks: [item.arabicChunk],
                            frenchMeanings: [item.frenchMeaning],
                            realSenseText: item.groupRealSense,
                          });
                        }
                      }}
                      style={[
                        styles.targetWordBox,
                        isTablet && styles.targetWordBoxTablet,
                        isCurrentSlot && styles.targetWordBoxCurrent,
                        isFilled && styles.targetWordBoxFilled,
                        isHovered && styles.targetWordBoxHovered,
                      ]}
                    >
                      <ThemedText
                        style={[
                          styles.targetWordText,
                          isTablet && styles.targetWordTextTablet,
                          isFilled
                            ? styles.targetWordFilledText
                            : styles.targetWordHiddenText,
                        ]}
                      >
                        {placedWord ?? item.arabicChunk}
                      </ThemedText>
                    </Pressable>
                  </Droppable>
                );
              })}
            </View>

            <View
              pointerEvents={isDragLocked ? "none" : "auto"}
              style={styles.wordBankContainer}
            >
              {availableWords.map((word) => (
                <DraggableArabicWord
                  key={`word-${cycle.id}-${word}-${resetVersions[word] ?? 0}`}
                  word={word}
                  isError={Boolean(wrongWords[word])}
                  isDragDisabled={isDragLocked}
                  isDraggingFlag={isDraggingFlag}
                  dragBoundsRef={dragBoundsRef}
                  isTablet={isTablet}
                  onDragStartWord={(w) => setActiveDragWord(w)}
                  onDragEndWord={() => {
                    setActiveDragWord(null);
                    setHoveredSlotIndex(null);
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.mascotSideBox}>
            <SvgAsset
              name="DinoBoyIndicatingSvg"
              width={activeMascotSize}
              height={activeMascotSize}
            />
          </View>
        </View>
      </View>
    </DropProvider>
  );
}

const styles = StyleSheet.create({
  introStage: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  introRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    width: "100%",
  },
  introTextColumn: {
    flex: 1,
    maxWidth: 420,
    alignItems: "flex-start",
    gap: 16,
  },
  introText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4A4843",
    lineHeight: 26,
  },
  advanceButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#2E9E4B",
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 20,
  },
  advanceButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  mascotBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  gameBody: {
    flex: 1,
    width: "100%",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  headerRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 8,
  },
  recouterButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#4A4A46",
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
  },
  recouterButtonDisabled: {
    opacity: 0.5,
  },
  recouterText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#9E9B93",
  },
  instructionText: {
    fontSize: 19,
    fontWeight: "700",
    color: "#A8A49B",
    textAlign: "center",
    flexShrink: 1,
  },
  splitStageRow: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  dndColumn: {
    flex: 1,
    height: "100%",
    justifyContent: "space-evenly",
    alignItems: "center",
    paddingVertical: 4,
  },
  mascotSideBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  legendContainer: {
    minHeight: 46,
    justifyContent: "center",
    alignItems: "center",
  },
  legendPill: {
    backgroundColor: "rgba(20, 20, 20, 0.88)",
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 10,
    alignItems: "center",
  },
  legendArabicText: {
    color: "#FFFDF7",
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "700",
    writingDirection: "rtl",
    textAlign: "center",
  },
  legendFrenchSubtext: {
    color: "#C8E6C9",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 1,
  },
  translationBuilderCard: {
    width: "100%",
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: "#D6D1C4",
    backgroundColor: "#FBF9F2",
    paddingHorizontal: 12,
    paddingVertical: 7,
    justifyContent: "center",
    alignItems: "center",
  },
  translationBuilderLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: "#6C7A68",
    marginBottom: 2,
  },
  translationBuilderText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: "#1F291F",
    textAlign: "center",
  },
  sentenceDropArea: {
    width: "100%",
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 6,
    minHeight: 60,
  },
  targetSlotDroppable: {
    borderRadius: 6,
  },
  targetSlotHovered: {
    transform: [{ scale: 1.04 }],
  },
  targetWordBox: {
    minWidth: 52,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: "#C6C2B7",
    justifyContent: "center",
    alignItems: "center",
  },
  targetWordBoxTablet: {
    minWidth: 66,
  },
  targetWordBoxCurrent: {
    borderBottomColor: "#39B54A",
    backgroundColor: "rgba(57, 181, 74, 0.08)",
  },
  targetWordBoxFilled: {
    backgroundColor: "#B7E4A6",
    borderWidth: 1,
    borderColor: "#6CA85B",
  },
  targetWordBoxHovered: {
    backgroundColor: "#C7E8B8",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#39B54A",
  },
  targetWordText: {
    fontSize: 20,
    lineHeight: 32,
    writingDirection: "rtl",
    textAlign: "center",
  },
  targetWordTextTablet: {
    fontSize: 24,
    lineHeight: 38,
  },
  targetWordHiddenText: {
    opacity: 0,
  },
  targetWordFilledText: {
    color: "#1B1B1B",
    fontWeight: "700",
    opacity: 1,
  },
  wordBankContainer: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
  },
  wordPill: {
    //backgroundColor: "#FBF9F2",
    borderWidth: 1.4,
    borderColor: "#2C2C2A",
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  wordPillTablet: {
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  wordPillError: {
    borderColor: "#DC2626",
    borderWidth: 2,
    backgroundColor: "#FEF2F2",
  },
  wordPillLocked: {
    opacity: 0.6,
  },
  arabicWordTextTablet: {
    fontSize: 22,
    lineHeight: 34,
  },
  arabicWordTextError: {
    color: "#DC2626",
  },
});