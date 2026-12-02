import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  IconArrowNarrowRight,
  IconVolume,
} from "@tabler/icons-react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import {
  Draggable,
  DropProvider,
  Droppable,
} from "react-native-reanimated-dnd";

import { GameHeader } from "@/components/Header";
import { SvgAsset } from "@/components/SvgAssets";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { ThemedText } from "@/components/ThemedText";
import { useSpeech } from "@/utils/lessons";

interface StoryWordItem {
  id: string;
  word: string;
}

// Target Arabic title in reading order (Right-to-Left: index 0 is rightmost)
const TARGET_TITLE_WORDS: StoryWordItem[] = [
  { id: "w1", word: "يَاسَمِينُ" },
  { id: "w2", word: "ذَهَبَتْ" },
  { id: "w3", word: "إِلَى..." },
];

const INITIAL_TITLE_WORDS: StoryWordItem[] = [
  TARGET_TITLE_WORDS[2],
  TARGET_TITLE_WORDS[0],
  TARGET_TITLE_WORDS[1],
];

const FRENCH_TITLE_HINT = "Yasmine est allée à...";

const FLIP_SPRING = {
  damping: 18,
  stiffness: 120,
  mass: 0.8,
};

interface StoryBookMetrics {
  pageWidth: number;
  pageHeight: number;
  lineHeight: number;
  headerHeight: number;
  marginRightPrimary: number;
  isTablet: boolean;
}

function useStoryBookMetrics(): StoryBookMetrics {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isTablet = Math.min(width, height) >= 600;
    const pageWidth = isTablet ? 235 : 162;
    const pageHeight = isTablet ? 305 : 225;
    const headerHeight = isTablet ? 30 : 22;
    const marginRightPrimary = isTablet ? 24 : 16;

    const usableHeight = Math.max(0, pageHeight - headerHeight - 8);
    const lineHeight = Math.floor(usableHeight / 8);

    return {
      pageWidth,
      pageHeight,
      lineHeight,
      headerHeight,
      marginRightPrimary,
      isTablet,
    };
  }, [width, height]);
}

/**
 * Typewriter effect for the Arabic story title when the book is open
 */
const TypewriterArabicTitle = ({
  text,
  frenchSubtitle,
  startTyping,
  metrics,
}: {
  text: string;
  frenchSubtitle: string;
  startTyping: boolean;
  metrics: StoryBookMetrics;
}) => {
  const [displayedCount, setDisplayedCount] = useState(0);
  const { lineHeight, isTablet } = metrics;

  useEffect(() => {
    if (!startTyping) {
      setDisplayedCount(0);
      return;
    }

    const startDelay = setTimeout(() => {
      let current = 0;
      const interval = setInterval(() => {
        current += 1;
        setDisplayedCount(current);
        if (current >= text.length) {
          clearInterval(interval);
        }
      }, 65);

      return () => clearInterval(interval);
    }, 340);

    return () => clearTimeout(startDelay);
  }, [startTyping, text]);

  const typedText = text.slice(0, displayedCount);
  const isDone = displayedCount >= text.length;

  return (
    <View style={styles.typedContentWrapper}>
      <Text
        style={[
          styles.typedArabicTitle,
          {
            lineHeight: lineHeight * 1.4,
            fontSize: isTablet ? 21 : 15.5,
          },
        ]}
      >
        {typedText}
        {startTyping && !isDone ? "|" : ""}
      </Text>

      {isDone && (
        <Text
          style={[
            styles.typedFrenchSubtitle,
            {
              marginTop: lineHeight * 0.6,
              fontSize: isTablet ? 13.5 : 10.5,
            },
          ]}
        >
          {frenchSubtitle}
        </Text>
      )}
    </View>
  );
};

/**
 * Ruled Notebook Page (RTL-adapted with pink margin on the right)
 */
const ArabicNotebookPaper = ({
  metrics,
  children,
}: {
  metrics: StoryBookMetrics;
  children?: React.ReactNode;
}) => {
  const {
    pageHeight,
    lineHeight,
    headerHeight,
    marginRightPrimary,
    isTablet,
  } = metrics;

  const usableHeight = Math.max(0, pageHeight - headerHeight - 8);
  const lineCount = Math.floor(usableHeight / lineHeight);

  return (
    <View style={styles.paperBase}>
      <View
        style={[
          styles.verticalMarginLine,
          { right: marginRightPrimary, width: isTablet ? 1.5 : 1 },
        ]}
      />

      <View
        style={[
          styles.pageHeader,
          {
            height: headerHeight,
            paddingRight: marginRightPrimary + 8,
            paddingLeft: 8,
          },
        ]}
      >
        <Text style={[styles.pageHeaderTag, isTablet && { fontSize: 11 }]}>
          p. 1
        </Text>
      </View>

      <View style={[styles.linesContainer, { paddingTop: headerHeight }]}>
        {Array.from({ length: lineCount }).map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.horizontalLine,
              {
                height: lineHeight,
                borderBottomWidth: isTablet ? 1.2 : 1,
              },
            ]}
          />
        ))}
      </View>

      <View
        style={[
          styles.paperContent,
          {
            paddingTop: headerHeight + lineHeight * 0.4,
            paddingRight: marginRightPrimary + 10,
            paddingLeft: 10,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

/**
 * 3D Flipping Book Leaf
 */
const BookLeaf = ({
  index,
  totalLeaves,
  pageWidth,
  pageHeight,
  progress,
  frontFace,
  backFace,
}: {
  index: number;
  totalLeaves: number;
  pageWidth: number;
  pageHeight: number;
  progress: SharedValue<number>;
  frontFace: React.ReactNode;
  backFace: React.ReactNode;
}) => {
  const containerAnimatedStyle = useAnimatedStyle(() => {
    const leafProgress = interpolate(
      progress.value,
      [index, index + 1],
      [0, 1],
      Extrapolation.CLAMP
    );

    const rotateY = interpolate(leafProgress, [0, 1], [0, -180]);
    const zIndex = leafProgress < 0.5 ? totalLeaves - index : index + 1;

    return {
      zIndex,
      transform: [
        { perspective: 1400 },
        { translateX: -pageWidth / 2 },
        { rotateY: `${rotateY}deg` },
        { translateX: pageWidth / 2 },
      ],
    };
  }, [index, totalLeaves, pageWidth]);

  const frontOpacityStyle = useAnimatedStyle(() => {
    const leafProgress = interpolate(
      progress.value,
      [index, index + 1],
      [0, 1],
      Extrapolation.CLAMP
    );
    return { opacity: leafProgress < 0.5 ? 1 : 0 };
  }, [index]);

  const backOpacityStyle = useAnimatedStyle(() => {
    const leafProgress = interpolate(
      progress.value,
      [index, index + 1],
      [0, 1],
      Extrapolation.CLAMP
    );
    return { opacity: leafProgress >= 0.5 ? 1 : 0 };
  }, [index]);

  return (
    <Animated.View
      style={[
        styles.leafContainer,
        { width: pageWidth, height: pageHeight },
        containerAnimatedStyle,
      ]}
    >
      <Animated.View style={[styles.face, frontOpacityStyle]}>
        {frontFace}
      </Animated.View>
      <Animated.View style={[styles.face, styles.backFace, backOpacityStyle]}>
        {backFace}
      </Animated.View>
    </Animated.View>
  );
};

/**
 * Interactive Animated Green Story Book:
 * - Opens via "Continuer" button, left swipe, or tap
 * - Closes via right swipe or tap
 */
const AnimatedStoryBook = ({
  isOpen,
  onToggleOpen,
  organizedTitle,
  frenchHint,
  avatarSize,
  metrics,
}: {
  isOpen: boolean;
  onToggleOpen: (nextOpen: boolean) => void;
  organizedTitle: string;
  frenchHint: string;
  avatarSize: number;
  metrics: StoryBookMetrics;
}) => {
  const { pageWidth, pageHeight, isTablet } = metrics;
  const flipProgress = useSharedValue(isOpen ? 1 : 0);
  const startFlipProgress = useSharedValue(isOpen ? 1 : 0);

  // Sync external state changes (such as pressing "Continuer")
  useEffect(() => {
    flipProgress.value = withSpring(isOpen ? 1 : 0, FLIP_SPRING);
  }, [flipProgress, isOpen]);

  // Swipe right to open (0 -> 1), swipe left to close (1 -> 0)
  const flipPanGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onBegin(() => {
      startFlipProgress.value = flipProgress.value;
    })
    .onUpdate((event) => {
      const delta = -event.translationX / (pageWidth * 1.25);
      flipProgress.value = Math.max(
        0,
        Math.min(1, startFlipProgress.value + delta)
      );
    })
    .onEnd((event) => {
      const velocityBoost = -event.velocityX / 1200;
      const targetState = Math.round(
        Math.max(0, Math.min(1, flipProgress.value + velocityBoost))
      );
      flipProgress.value = withSpring(targetState, FLIP_SPRING);
      runOnJS(onToggleOpen)(targetState === 1);
    });

  // Tap book cover or spread to toggle open/closed
  const tapGesture = Gesture.Tap().onEnd(() => {
    const nextState = flipProgress.value < 0.5 ? 1 : 0;
    flipProgress.value = withSpring(nextState, FLIP_SPRING);
    runOnJS(onToggleOpen)(nextState === 1);
  });

  const bookGesture = Gesture.Race(flipPanGesture, tapGesture);

  // Keep the spine centered while the cover rotates over the left page.
  const bookSpineStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      flipProgress.value,
      [0, 1],
      [-pageWidth / 2, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateX }],
    };
  }, [pageWidth]);

  return (
    <GestureDetector gesture={bookGesture}>
      <View
        style={[
          styles.bookStage,
          {
            width: pageWidth * 2 + 12,
            height: pageHeight + 10,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.bookSpineAnchor,
            { height: pageHeight },
            bookSpineStyle,
          ]}
        >
          {/* LEAF 0: GREEN FRONT COVER + INSIDE COVER */}
          <BookLeaf
            index={0}
            totalLeaves={2}
            pageWidth={pageWidth}
            pageHeight={pageHeight}
            progress={flipProgress}
            frontFace={
              <View style={styles.bookCard}>
                <View
                  style={[
                    styles.bookSpine,
                    { width: isTablet ? 16 : 12 },
                  ]}
                />
                <View style={styles.bookInnerContent}>
                  <Text
                    style={[
                      styles.bookCoverTitle,
                      isTablet && styles.bookCoverTitleTablet,
                    ]}
                  >
                    {"Mon livre\nd’histoire en\narabe"}
                  </Text>

                  <View
                    style={[
                      styles.avatarBadge,
                      {
                        width: avatarSize + 10,
                        height: avatarSize + 10,
                        borderRadius: (avatarSize + 10) / 2,
                      },
                    ]}
                  >
                    <SvgAsset
                      name="DinoProfileAvatarSvg"
                      width={avatarSize}
                      height={avatarSize}
                      style={{ aspectRatio: 1 }}
                    />
                  </View>
                </View>
              </View>
            }
            backFace={
              <View style={styles.insideCover}>
                <View style={styles.insideCoverBadge}>
                  <SvgAsset
                    name="DinoProfileAvatarSvg"
                    width={isTablet ? 58 : 42}
                    height={isTablet ? 58 : 42}
                    style={{ aspectRatio: 1 }}
                  />
                </View>
                <Text
                  style={[
                    styles.insideCoverText,
                    isTablet && { fontSize: 13 },
                  ]}
                >
                  Chapitre 1
                </Text>
              </View>
            }
          />

          {/* BASE RIGHT LINED NOTEBOOK PAGE */}
          <View
            style={[
              styles.baseRightPage,
              { width: pageWidth, height: pageHeight },
            ]}
          >
            <ArabicNotebookPaper metrics={metrics}>
              <TypewriterArabicTitle
                text={organizedTitle}
                frenchSubtitle={frenchHint}
                startTyping={isOpen}
                metrics={metrics}
              />
            </ArabicNotebookPaper>
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
};

export default function OrganizeArabicStoryTitleScreen() {
  const { speak } = useSpeech();
  const bookMetrics = useStoryBookMetrics();
  const { isTablet } = bookMetrics;

  const avatarSize = isTablet ? 86 : 60;

  const [slots, setSlots] = useState<StoryWordItem[]>(() => [
    ...INITIAL_TITLE_WORDS,
  ]);
  const [dragResetVersion, setDragResetVersion] = useState<number>(0);
  const [hasFinished, setHasFinished] = useState<boolean>(false);
  const [isBookOpened, setIsBookOpened] = useState<boolean>(false);

  const dragBoundsRef = useAnimatedRef<View>();

  const fullArabicSentence = useMemo(
    () => TARGET_TITLE_WORDS.map((w) => w.word).join(" "),
    []
  );

  const isOrderCorrect = useMemo(
    () => slots.every((item, index) => item.id === TARGET_TITLE_WORDS[index].id),
    [slots]
  );

  const speakTitle = useCallback(() => {
    void speak(fullArabicSentence, "ar-SA");
  }, [fullArabicSentence, speak]);

  useEffect(() => {
    speakTitle();
  }, [speakTitle]);

  const finishGame = useCallback(() => {
    if (hasFinished) return;
    setHasFinished(true);
    void speak("Bravo !", "fr-FR");
  }, [hasFinished, speak]);

  const handleSwapDrop = useCallback(
    (draggedIndex: number, targetIndex: number) => {
      if (hasFinished || draggedIndex === targetIndex) {
        setDragResetVersion((v) => v + 1);
        return;
      }

      const updatedSlots = [...slots];
      const temp = updatedSlots[draggedIndex];
      updatedSlots[draggedIndex] = updatedSlots[targetIndex];
      updatedSlots[targetIndex] = temp;

      setSlots(updatedSlots);
      setDragResetVersion((v) => v + 1);

      void speak(temp.word, "ar-SA");

      const solved = updatedSlots.every(
        (item, idx) => item.id === TARGET_TITLE_WORDS[idx].id
      );

      if (solved) {
        finishGame();
      }
    },
    [finishGame, hasFinished, slots, speak]
  );

  const handleToggleBookOpen = useCallback(
    (nextOpen: boolean) => {
      setIsBookOpened(nextOpen);
      if (nextOpen && (hasFinished || isOrderCorrect)) {
        void speak(fullArabicSentence, "ar-SA");
      }
    },
    [fullArabicSentence, hasFinished, isOrderCorrect, speak]
  );

  const handleContinuePress = useCallback(() => {
    if (hasFinished || isOrderCorrect) {
      if (!hasFinished) {
        finishGame();
      }
      if (!isBookOpened) {
        setIsBookOpened(true);
        void speak(fullArabicSentence, "ar-SA");
      } else {
        void speak("Super !", "fr-FR");
      }
    } else {
      void speak("Essaie encore", "fr-FR");
    }
  }, [
    finishGame,
    fullArabicSentence,
    hasFinished,
    isBookOpened,
    isOrderCorrect,
    speak,
  ]);

  return (
    <GestureHandlerRootView style={styles.rootView}>
      <ThemedSafeAreaView
        lightColor="#F6F4EC"
        darkColor="#1e1d1d"
        style={styles.safeArea}
      >
        <GameHeader
          trophiesCount={5}
          coinsCount={4}
          settingsRoute="/games/yachane/settings/SettingsScreen"
          currentProfile={{
            name: "Dino",
            avatarSvgName: "DinoProfileAvatarSvg",
            startScreenRoute: "/games/yachane/StartScreen",
          }}
          otherProfile={{
            name: "Ayla",
            avatarSvgName: "PrincessProfileAvatarSvg",
            startScreenRoute: "/games/ayla/StartScreen",
          }}
          progressBar={{
            isActive: hasFinished || isOrderCorrect,
          }}
        />

        <DropProvider>
          <View
            ref={dragBoundsRef}
            collapsable={false}
            style={styles.contentContainer}
          >
            <View style={styles.bookColumn}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={speakTitle}
                style={[
                  styles.speakerButton,
                  isTablet && styles.speakerButtonTablet,
                ]}
              >
                <IconVolume
                  size={isTablet ? 28 : 20}
                  color="#1E1E1E"
                  strokeWidth={1.8}
                />
              </TouchableOpacity>

              <AnimatedStoryBook
                isOpen={isBookOpened}
                onToggleOpen={handleToggleBookOpen}
                organizedTitle={fullArabicSentence}
                frenchHint={FRENCH_TITLE_HINT}
                avatarSize={avatarSize}
                metrics={bookMetrics}
              />
            </View>

            <View style={styles.interactionColumn}>
              <View style={styles.instructionsBlock}>
                <ThemedText
                  style={[
                    styles.instructionTitle,
                    isTablet && styles.instructionTitleTablet,
                  ]}
                >
                  organises le titre
                </ThemedText>

                <ThemedText
                  style={[
                    styles.frenchHintText,
                    isTablet && styles.frenchHintTextTablet,
                  ]}
                >
                  {FRENCH_TITLE_HINT}
                </ThemedText>
              </View>

              <View style={styles.wordsRowRTL}>
                {slots.map((item, slotIndex) => {
                  const isSlotSolved =
                    hasFinished &&
                    item.id === TARGET_TITLE_WORDS[slotIndex].id;

                  return (
                    <Droppable
                      key={`slot-${slotIndex}`}
                      droppableId={`slot-${slotIndex}`}
                      dropAlignment="center"
                      activeStyle={styles.wordSlotHover}
                      onDrop={(draggedIndex: number) =>
                        handleSwapDrop(Number(draggedIndex), slotIndex)
                      }
                    >
                      <View
                        style={[
                          styles.wordSlotBox,
                          isTablet && styles.wordSlotBoxTablet,
                          isSlotSolved && styles.wordSlotSolved,
                        ]}
                      >
                        <Draggable
                          key={`${item.id}-${slotIndex}-${dragResetVersion}`}
                          data={slotIndex}
                          dragBoundsRef={
                            dragBoundsRef as React.RefObject<View>
                          }
                          collisionAlgorithm="center"
                          dragDisabled={hasFinished}
                        >
                          <View style={styles.wordPill}>
                            <ThemedText
                              style={[
                                styles.arabicWordText,
                                isTablet && styles.arabicWordTextTablet,
                              ]}
                            >
                              {item.word}
                            </ThemedText>
                          </View>
                        </Draggable>
                      </View>
                    </Droppable>
                  );
                })}
              </View>

              {hasFinished && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.continueButton,
                    isBookOpened && styles.continueButtonSuccess,
                  ]}
                  onPress={handleContinuePress}
                >
                  <Text style={styles.continueButtonText}>
                    {isBookOpened ? "Suivant" : "Continuer"}
                  </Text>
                  <IconArrowNarrowRight size={20} color="#FFFFFF" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </DropProvider>
      </ThemedSafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  rootView: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  contentContainer: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 20,
  },
  bookColumn: {
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  interactionColumn: {
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  speakerButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1E1E1E",
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  speakerButtonTablet: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },

  /* --- 3D Book Stage & Leaves --- */
  bookStage: {
    alignItems: "center",
    justifyContent: "center",
  },
  bookSpineAnchor: {
    position: "relative",
    width: 0,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  leafContainer: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  face: {
    ...StyleSheet.absoluteFillObject,
    //backfaceVisibility: "hidden",
  },
  backFace: {
    transform: [{ rotateY: "180deg" }],
  },
  baseRightPage: {
    position: "absolute",
    left: 0,
    top: 0,
    zIndex: 0,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 4,
  },

  /* --- Green Front Cover --- */
  bookCard: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#34C749",
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 5,
  },
  bookSpine: {
    height: "100%",
    backgroundColor: "#2BB33F",
  },
  bookInnerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    gap: 14,
  },
  bookCoverTitle: {
    color: "#DFF898",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 21,
  },
  bookCoverTitleTablet: {
    fontSize: 22,
    lineHeight: 29,
  },
  avatarBadge: {
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },

  /* --- Inside Left Cover --- */
  insideCover: {
    flex: 1,
    backgroundColor: "#2BB33F",
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderRightWidth: 2,
    borderRightColor: "#229633",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    gap: 10,
  },
  insideCoverBadge: {
    backgroundColor: "#FFFFFF",
    padding: 6,
    borderRadius: 999,
  },
  insideCoverText: {
    color: "#DFF898",
    fontSize: 11,
    fontWeight: "700",
  },

  /* --- Ruled Notebook Page --- */
  paperBase: {
    flex: 1,
    backgroundColor: "#FFFDF7",
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderLeftWidth: 1,
    borderLeftColor: "#E2DFD5",
    position: "relative",
  },
  verticalMarginLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "#F395BC",
    zIndex: 2,
  },
  pageHeader: {
    justifyContent: "flex-end",
    alignItems: "flex-start",
  },
  pageHeaderTag: {
    fontSize: 9,
    fontWeight: "600",
    color: "#9E9B90",
  },
  linesContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  horizontalLine: {
    width: "100%",
    borderBottomColor: "#88B8CC",
  },
  paperContent: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    alignItems: "flex-end",
  },
  typedContentWrapper: {
    width: "100%",
    alignItems: "flex-end",
  },
  typedArabicTitle: {
    fontWeight: "800",
    color: "#141414",
    textAlign: "right",
    writingDirection: "rtl",
  },
  typedFrenchSubtitle: {
    fontWeight: "600",
    color: "#5C6B73",
    textAlign: "right",
    fontStyle: "italic",
  },

  /* --- Game Controls & Slots --- */
  instructionsBlock: {
    alignItems: "center",
    gap: 10,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222222",
  },
  instructionTitleTablet: {
    fontSize: 19,
  },
  frenchHintText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#A5A39B",
  },
  frenchHintTextTablet: {
    fontSize: 17,
  },
  wordsRowRTL: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: 8,
  },
  wordSlotBox: {
    minWidth: 68,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 3,
    borderStyle: "dashed",
    borderColor: "#8CC5E3",
    borderRadius: 4,
    backgroundColor: "rgba(140, 197, 227, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  wordSlotBoxTablet: {
    minWidth: 88,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  wordSlotHover: {
    borderColor: "#2563EB",
    backgroundColor: "rgba(59, 130, 246, 0.16)",
  },
  wordSlotSolved: {
    borderColor: "#16A34A",
    backgroundColor: "rgba(22, 163, 74, 0.12)",
  },
  wordPill: {
    alignItems: "center",
    justifyContent: "center",
  },
  arabicWordText: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111111",
    writingDirection: "rtl",
  },
  arabicWordTextTablet: {
    fontSize: 30,
  },
  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0D0D0D",
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 22,
    marginBottom: 4,
  },
  continueButtonSuccess: {
    backgroundColor: "#16A34A",
  },
  continueButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});