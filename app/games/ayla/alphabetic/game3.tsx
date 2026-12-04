import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Text,
} from "react-native";
import { IconArrowNarrowRight } from "@tabler/icons-react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  useAnimatedRef,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { DropProvider, Draggable, Droppable } from "react-native-reanimated-dnd";

import { GameHeader } from "@/components/Header";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { ThemedText } from "@/components/ThemedText";
import { useAyla } from "@/context/AylaContext";
import { TimerConverter, useSpeech } from "@/utils/lessons";
import { router } from "expo-router";

type SequenceItem = number | string;

// Hardcoded sequence input (swap to [1, 2, 3, 4, 5, 6, 7, 8, 9] for numbers)
// Hardcoded sequence input (swap to [1, 2, 3, ..., 9] for numbers)
const SEQUENCE_ITEMS: readonly SequenceItem[] = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
];

const GAME_MODE: "numbers" | "letters" = "letters";
const TOTAL_ITEMS = SEQUENCE_ITEMS.length;

/**
 * Editable relative coordinates (0 to 1) inside the drag zone.
 * Keyed by each hardcoded item in SEQUENCE_ITEMS.
 */
const DRAG_ZONE_POSITIONS: Record<string, { x: number; y: number }> = {
  A: { x: 0.49, y: 0.08 },
  B: { x: 0.48, y: 0.28 },
  C: { x: 0.52, y: 0.28 },
  D: { x: 0.42, y: 0.34 },
  E: { x: 0.48, y: 0.54 },
  F: { x: 0.52, y: 0.54 },
  G: { x: 0.39, y: 0.60 },
  H: { x: 0.61, y: 0.60 },
  I: { x: 0.55, y: 0.80 },
  J: { x: 0.12, y: 0.16 },
  K: { x: 0.24, y: 0.22 },
  L: { x: 0.35, y: 0.14 },
  M: { x: 0.65, y: 0.15 },
  N: { x: 0.76, y: 0.24 },
  O: { x: 0.88, y: 0.16 },
  P: { x: 0.15, y: 0.42 },
  Q: { x: 0.28, y: 0.48 },
  R: { x: 0.72, y: 0.46 },
  S: { x: 0.85, y: 0.42 },
  T: { x: 0.14, y: 0.68 },
  U: { x: 0.26, y: 0.74 },
  V: { x: 0.38, y: 0.78 },
  W: { x: 0.64, y: 0.76 },
  X: { x: 0.76, y: 0.68 },
  Y: { x: 0.87, y: 0.78 },
  Z: { x: 0.50, y: 0.92 },
};

const NOTEBOOK_LINE_COUNT = 10;

interface NotebookMetrics {
  sheetWidth: number;
  lineSpacing: number;
  marginLeft: number;
  isTablet: boolean;
}

function useNotebookMetrics(): NotebookMetrics {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const minSide = Math.min(width, height);
    const isTablet = minSide >= 600;

    const sheetWidth = isTablet ? Math.min(width * 0.6, 520) : width * 0.88;
    const lineSpacing = isTablet ? 44 : 30;
    const marginLeft = Math.round(sheetWidth * 0.1);

    return {
      sheetWidth,
      lineSpacing,
      marginLeft,
      isTablet,
    };
  }, [width, height]);
}

function formatSpeechText(value: SequenceItem): string {
  if (value === 8) {
    return "huite";
  }
  return `${value}`;
}

/**
 * Minimalist ruled notebook built strictly with 1px-thick Views
 * so droppable slots sit cleanly between the ruled horizontal lines.
 */
const RuledNotebookSheet = ({
  metrics,
  placedItems,
  currentExpectedIndex,
  onDrop,
  onSpeakCurrentItem,
}: {
  metrics: NotebookMetrics;
  placedItems: SequenceItem[];
  currentExpectedIndex: number;
  onDrop: (draggedValue: SequenceItem, targetSlotIndex: number) => void;
  onSpeakCurrentItem: () => void;
}) => {
  const { sheetWidth, lineSpacing, marginLeft, isTablet } = metrics;
  const totalHeight = NOTEBOOK_LINE_COUNT * lineSpacing;
  const slotHeight = lineSpacing;

  return (
    <View
      style={[
        styles.notebookSheet,
        { width: sheetWidth, height: totalHeight },
      ]}
    >
      {/* Vertical pink margin line (width = 1) */}
      <View
        pointerEvents="none"
        style={[
          styles.verticalMarginLine,
          {
            left: marginLeft,
            height: totalHeight + 22,
            top: -22,
          },
        ]}
      />

      {/* Horizontal blue ruled lines (height = 1) */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {Array.from({ length: NOTEBOOK_LINE_COUNT }).map((_, index) => (
          <View
            key={`rule-${index}`}
            style={[
              styles.horizontalRuleLine,
              { top: (index + 1) * lineSpacing },
            ]}
          />
        ))}
      </View>

      {/* Droppable slots aligned right between the horizontal notebook lines */}
      <View
        style={[
          styles.slotsOverlay,
          {
            paddingTop: lineSpacing,
            paddingLeft: marginLeft + (isTablet ? 24 : 16),
            paddingRight: isTablet ? 24 : 16,
          },
        ]}
      >
        {SEQUENCE_ITEMS.map((expectedItem, slotIndex) => {
          const isPlaced = placedItems.includes(expectedItem);
          const isCurrent = slotIndex === currentExpectedIndex;

          return (
            <Droppable
              key={`sequence-slot-${slotIndex}-${String(expectedItem)}`}
              droppableId={`sequence-slot-${slotIndex}`}
              capacity={1}
              dropDisabled={isPlaced}
              dropAlignment="center"
              style={[styles.sequenceDropSlotWrapper, { height: slotHeight }]}
              activeStyle={styles.sequenceDropSlotHover}
              onDrop={(dragged: SequenceItem) => onDrop(dragged, slotIndex)}
            >
              <Pressable
                onPress={onSpeakCurrentItem}
                style={[
                  styles.sequenceDropSlot,
                  { height: slotHeight - 2 },
                  isCurrent && styles.sequenceDropSlotActive,
                ]}
              >
                <ThemedText
                  style={[
                    styles.sequenceGlyph,
                    isTablet && styles.sequenceGlyphTablet,
                  ]}
                >
                  {isPlaced ? String(expectedItem) : ""}
                </ThemedText>
              </Pressable>
            </Droppable>
          );
        })}
      </View>
    </View>
  );
};

/**
 * Draggable sequence item positioned using the coordinates in DRAG_ZONE_POSITIONS
 */
const ScatteredSequenceToken = ({
  value,
  position,
  zoneSize,
  isTablet,
  isHintColorVisible,
  isDraggingItem,
  dragBoundsRef,
  onDragStateChange,
  onSpeak,
}: {
  value: SequenceItem;
  position: { x: number; y: number };
  zoneSize: { width: number; height: number };
  isTablet: boolean;
  isHintColorVisible: boolean;
  isDraggingItem: SharedValue<boolean>;
  dragBoundsRef: React.RefObject<View | Animated.View | null>;
  onDragStateChange: (dragging: boolean) => void;
  onSpeak: (value: SequenceItem) => void;
}) => {
  const tokenBoxSize = isTablet ? 44 : 36;

  if (zoneSize.width === 0 || zoneSize.height === 0) return null;

  const left = Math.max(
    0,
    Math.min(
      zoneSize.width - tokenBoxSize,
      position.x * zoneSize.width - tokenBoxSize / 2
    )
  );
  const top = Math.max(
    0,
    Math.min(
      zoneSize.height - tokenBoxSize,
      position.y * zoneSize.height - tokenBoxSize / 2
    )
  );

  return (
    <View
      style={[
        styles.scatteredTokenAnchor,
        {
          left,
          top,
          width: tokenBoxSize,
          height: tokenBoxSize,
        },
      ]}
    >
      <Draggable
        data={value}
        dragBoundsRef={dragBoundsRef as React.RefObject<View | Animated.View>}
        collisionAlgorithm="center"
        onDragStart={() => {
          isDraggingItem.value = true;
          onDragStateChange(true);
        }}
        onDragEnd={() => {
          isDraggingItem.value = false;
          onDragStateChange(false);
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Lettre ${value}`}
          onPress={() => onSpeak(value)}
          style={styles.plainSequenceItem}
        >
          <ThemedText
            style={[
              styles.sequenceGlyph,
              isTablet && styles.sequenceGlyphTablet,
              isHintColorVisible && styles.hintSequenceGlyph,
            ]}
          >
            {String(value)}
          </ThemedText>
        </Pressable>
      </Draggable>
    </View>
  );
};

export default function SequenceNotebookGameScreen() {
  const { nextStage, setGameScore } = useAyla();
  const { speak } = useSpeech();
  const metrics = useNotebookMetrics();
  const { isTablet } = metrics;

  const [dragPool, setDragPool] = useState<SequenceItem[]>(() => [
    ...SEQUENCE_ITEMS,
  ]);
  const [placedItems, setPlacedItems] = useState<SequenceItem[]>([]);
  const [dragResetVersions, setDragResetVersions] = useState<
    Record<string, number>
  >({});
  const [mistakeCount, setMistakeCount] = useState<number>(0);
  const [time, setTime] = useState<number>(0);
  const [currentItemStartTime, setCurrentItemStartTime] = useState<number>(0);
  const [hintTargetIndex, setHintTargetIndex] = useState<number | null>(null);
  const [hintColorVisible, setHintColorVisible] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [hasFinished, setHasFinished] = useState<boolean>(false);
  const [dragZoneSize, setDragZoneSize] = useState({ width: 0, height: 0 });

  const hintTriggeredIndex = useRef<number | null>(null);
  const isDraggingItem = useSharedValue(false);
  const dragBoundsRef = useAnimatedRef<View>();

  const gameTitle = useMemo(
    () =>
      GAME_MODE === "letters"
        ? "Écoute et glisse la bonne lettre"
        : "Compte et glisse le bon nombre",
    []
  );

  const currentExpectedIndex = placedItems.length;
  const currentExpectedItem = SEQUENCE_ITEMS[currentExpectedIndex];

  useEffect(() => {
    if (SEQUENCE_ITEMS.length > 0) {
      void speak(formatSpeechText(SEQUENCE_ITEMS[0]), "fr-FR");
    }
  }, [speak]);

  useEffect(() => {
    if (isPaused || hasFinished) return;

    const interval = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [hasFinished, isPaused]);

  useEffect(() => {
    if (
      isPaused ||
      hasFinished ||
      currentExpectedItem === undefined ||
      time - currentItemStartTime < 10 ||
      hintTriggeredIndex.current === currentExpectedIndex
    ) {
      return;
    }

    hintTriggeredIndex.current = currentExpectedIndex;
    setHintTargetIndex(currentExpectedIndex);
  }, [
    currentExpectedIndex,
    currentExpectedItem,
    currentItemStartTime,
    hasFinished,
    isPaused,
    time,
  ]);

  useEffect(() => {
    if (hintTargetIndex === null || hasFinished) return;

    let isVisible = true;
    setHintColorVisible(isVisible);

    const blinkInterval = setInterval(() => {
      isVisible = !isVisible;
      setHintColorVisible(isVisible);
    }, 500);
    const hintTimeout = setTimeout(() => {
      clearInterval(blinkInterval);
      setHintColorVisible(false);
      setHintTargetIndex(null);
    }, 3000);

    return () => {
      clearInterval(blinkInterval);
      clearTimeout(hintTimeout);
    };
  }, [hasFinished, hintTargetIndex]);

  const finishGame = useCallback(
    (finalMistakes: number) => {
      if (hasFinished) return;

      setHasFinished(true);

      void speak("Bravo ! Tu as terminé.", "fr-FR");
      setGameScore((prev) => [
        ...prev,
        {
          score: `${TOTAL_ITEMS}/${TOTAL_ITEMS} · erreurs: ${finalMistakes}`,
          name: gameTitle,
          duration: TimerConverter(Math.max(1, time)),
        },
      ]);
    },
    [gameTitle, hasFinished, setGameScore, speak, time]
  );

  const replayCurrentItem = useCallback(() => {
    if (!isPaused && currentExpectedItem !== undefined) {
      void speak(formatSpeechText(currentExpectedItem), "fr-FR");
    }
  }, [currentExpectedItem, isPaused, speak]);

  const handleDrop = useCallback(
    (draggedValue: SequenceItem, targetSlotIndex: number) => {
      isDraggingItem.value = false;

      if (
        isPaused ||
        hasFinished ||
        currentExpectedItem === undefined ||
        targetSlotIndex < 0 ||
        targetSlotIndex >= SEQUENCE_ITEMS.length
      ) {
        return;
      }

      const expectedAtSlot = SEQUENCE_ITEMS[targetSlotIndex];
      const isCorrect =
        draggedValue === currentExpectedItem &&
        expectedAtSlot === currentExpectedItem &&
        targetSlotIndex === currentExpectedIndex;

      if (isCorrect) {
        void speak("Bravo", "fr-FR");

        const updatedPlaced = [...placedItems, draggedValue];
        setPlacedItems(updatedPlaced);
        setDragPool((prev) => prev.filter((val) => val !== draggedValue));
        setCurrentItemStartTime(time);

        if (updatedPlaced.length >= TOTAL_ITEMS) {
          finishGame(mistakeCount);
          return;
        }

        const nextItem = SEQUENCE_ITEMS[updatedPlaced.length];
        if (nextItem !== undefined) {
          setTimeout(() => {
            void speak(formatSpeechText(nextItem), "fr-FR");
          }, 800);
        }
      } else {
        void speak("Faux", "fr-FR");
        setMistakeCount((prev) => prev + 1);
        const key = String(draggedValue);
        setDragResetVersions((prev) => ({
          ...prev,
          [key]: (prev[key] ?? 0) + 1,
        }));
      }
    },
    [
      currentExpectedIndex,
      currentExpectedItem,
      finishGame,
      hasFinished,
      isDraggingItem,
      isPaused,
      mistakeCount,
      placedItems,
      speak,
      time,
    ]
  );

  return (
    <GestureHandlerRootView style={styles.rootView}>
      <ThemedSafeAreaView darkColor="#1e1d1d" style={styles.safeArea}>
        <GameHeader
          trophiesCount={0}
          coinsCount={0}
          settingsRoute="/games/ayla/settings/SettingsScreen"
          scoringRoute="/games/ayla/EndScreen"
          currentProfile={{
            name: "Ayla",
            avatarSvgName: "PrincessProfileAvatarSvg",
            startScreenRoute: "/games/ayla/StartScreen",
          }}
          otherProfile={{
            name: "Dino",
            avatarSvgName: "DinoProfileAvatarSvg",
            startScreenRoute: "/games/yachane/StartScreen",
          }}
        />

        <DropProvider>
          <View style={styles.gameBody}>
            <View
              ref={dragBoundsRef}
              collapsable={false}
              style={styles.dragBounds}
            >
              {/* Upper Drag Zone with constant-positioned items */}
              <View
                pointerEvents={isPaused ? "none" : "auto"}
                style={styles.dragZone}
                onLayout={(e) => {
                  const { width, height } = e.nativeEvent.layout;
                  setDragZoneSize({ width, height });
                }}
              >
                {dragPool.map((value) => {
                  const key = String(value);
                  return (
                    <ScatteredSequenceToken
                      key={`drag-item-${key}-${dragResetVersions[key] ?? 0}`}
                      value={value}
                      position={
                        DRAG_ZONE_POSITIONS[key] ?? { x: 0.5, y: 0.5 }
                      }
                      zoneSize={dragZoneSize}
                      isTablet={isTablet}
                      isHintColorVisible={
                        value === currentExpectedItem &&
                        hintTargetIndex === currentExpectedIndex &&
                        hintColorVisible
                      }
                      isDraggingItem={isDraggingItem}
                      dragBoundsRef={dragBoundsRef}
                      onDragStateChange={() => {}}
                      onSpeak={(letter) => {
                        void speak(formatSpeechText(letter), "fr-FR");
                      }}
                    />
                  );
                })}
              </View>

              {/* Lower Notebook Drop Zone */}
              <View
                pointerEvents={isPaused ? "none" : "auto"}
                style={styles.notebookStage}
              >
                <RuledNotebookSheet
                  metrics={metrics}
                  placedItems={placedItems}
                  currentExpectedIndex={currentExpectedIndex}
                  onDrop={handleDrop}
                  onSpeakCurrentItem={replayCurrentItem}
                />
              </View>
            </View>
          </View>
        </DropProvider>

        {hasFinished && (
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              backgroundColor: "#16A34A",
              paddingVertical: 13,
              paddingHorizontal: 20,
              borderRadius: 24,
            }}
            onPress={() => 
              router.replace("/games/ayla/alphabetic/game4")
            //  nextStage()
            }
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 15,
                fontWeight: "700",
              }}
            >
              Continuer
            </Text>
            <IconArrowNarrowRight size={21} color="#FFFFFF" />
          </TouchableOpacity>
        )}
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
  gameBody: {
    flex: 1,
  },
  dragBounds: {
    flex: 1,
    width: "100%",
    justifyContent: "space-between",
    paddingBottom: 24,
  },
  dragZone: {
    width: "100%",
    height: "36%",
    position: "relative",
    zIndex: 10,
    elevation: 10,
  },
  scatteredTokenAnchor: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  plainSequenceItem: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  sequenceGlyph: {
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 34,
    textAlign: "center",
  },
  sequenceGlyphTablet: {
    fontSize: 32,
    lineHeight: 38,
  },
  hintSequenceGlyph: {
    color: "#16A34A",
  },
  notebookStage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  notebookSheet: {
    position: "relative",
  },
  verticalMarginLine: {
    position: "absolute",
    width: 1,
    backgroundColor: "#F395BC",
    zIndex: 2,
  },
  horizontalRuleLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "#88B8CC",
  },
  slotsOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
    zIndex: 3,
  },
  sequenceDropSlotWrapper: {
    width: "33.333%",
    justifyContent: "center",
    alignItems: "center",
  },
  sequenceDropSlot: {
    width: "86%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 6,
  },
  sequenceDropSlotActive: {
    backgroundColor: "rgba(59, 130, 246, 0.06)",
  },
  sequenceDropSlotHover: {
    backgroundColor: "rgba(59, 130, 246, 0.16)",
    borderColor: "#3B82F6",
    borderWidth: 1,
    borderStyle: "dashed",
  },
});