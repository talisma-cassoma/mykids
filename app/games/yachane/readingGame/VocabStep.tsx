import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { IconChevronRight } from "@tabler/icons-react-native";

import { SvgAsset } from "@/components/SvgAssets";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useYachane } from "@/context/YachaneContext";
import { useSpeech } from "@/utils/lessons";
import { KeyWordPair, sharedGameStyles, shuffleArray } from "./gameTypes";

interface VocabStepProps {
  cycleKey: string;
  keyWords: KeyWordPair[];
  onMistake: () => void;
  onProgressChange: (matchedCount: number, totalCount: number) => void;
  onCompleteChange: (completed: boolean) => void;
}

const INTRO_MESSAGE =
  "Verifions si tu te rappelle encore des mots que tu as appris";

export function VocabStep({
  cycleKey,
  keyWords,
  onMistake,
  onProgressChange,
  onCompleteChange,
}: VocabStepProps) {
  const { mode } = useYachane();
  const { speak, stop } = useSpeech();
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;
  const mascotSize = isTablet ? 190 : 135;

  const [hasAcceptedIntro, setHasAcceptedIntro] = useState<boolean>(false);
  const [leftWords, setLeftWords] = useState<KeyWordPair[]>(() => keyWords);
  const [rightWords, setRightWords] = useState<KeyWordPair[]>(() =>
    shuffleArray(keyWords)
  );
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<KeyWordPair | null>(null);
  const [selectedRight, setSelectedRight] = useState<KeyWordPair | null>(null);
  const [wrongPairFlash, setWrongPairFlash] = useState<boolean>(false);

  const introSpokenRef = useRef<boolean>(false);

  useEffect(() => {
    stop();
    introSpokenRef.current = false;

    const isEmpty = keyWords.length === 0;
    setHasAcceptedIntro(isEmpty);
    setLeftWords(keyWords);
    setRightWords(shuffleArray(keyWords));
    setMatchedIds([]);
    setSelectedLeft(null);
    setSelectedRight(null);
    setWrongPairFlash(false);
  }, [cycleKey, keyWords.length, stop]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  useEffect(() => {
    if (hasAcceptedIntro || keyWords.length === 0 || introSpokenRef.current) {
      return;
    }

    introSpokenRef.current = true;
    void speak(INTRO_MESSAGE, "fr-FR");
  }, [hasAcceptedIntro, keyWords.length, speak]);

  const handleConfirmIntro = useCallback(() => {
    stop();
    setHasAcceptedIntro(true);
    setSelectedLeft(null);
    setSelectedRight(null);
    setWrongPairFlash(false);
  }, [stop]);

  useEffect(() => {
    onProgressChange(matchedIds.length, keyWords.length);
    const done = keyWords.length > 0 && matchedIds.length >= keyWords.length;
    onCompleteChange(done);
  }, [keyWords.length, matchedIds.length, onCompleteChange, onProgressChange]);

  useEffect(() => {
    if (!hasAcceptedIntro || !selectedLeft || !selectedRight) return;

    const isMatch = selectedLeft.id === selectedRight.id;
    let timeoutId: ReturnType<typeof setTimeout>;

    if (isMatch) {
      if (!matchedIds.includes(selectedLeft.id)) {
        setMatchedIds((prev) => [...prev, selectedLeft.id]);
      }
      timeoutId = setTimeout(() => {
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 200);
    } else {
      onMistake();
      setWrongPairFlash(true);
      void speak("Faux, essaie encore", "fr-FR");
      timeoutId = setTimeout(() => {
        setWrongPairFlash(false);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 450);
    }

    return () => clearTimeout(timeoutId);
  }, [
    hasAcceptedIntro,
    matchedIds,
    onMistake,
    selectedLeft,
    selectedRight,
    speak,
  ]);

  const renderLeftItem = ({ item }: { item: KeyWordPair }) => {
    const isMatched = matchedIds.includes(item.id);
    const isSelected = selectedLeft?.id === item.id;

    return (
      <TouchableOpacity
        disabled={isMatched || wrongPairFlash}
        style={[
          styles.vocabCard,
          { backgroundColor: Colors[mode].background },
          isSelected && {
            backgroundColor: Colors[mode].selectedBg,
            borderColor: wrongPairFlash ? "#DC2626" : Colors[mode].selectedBorder,
          },
          isMatched && {
            backgroundColor: Colors[mode].matchedBg,
            borderColor: Colors[mode].matchedBorder,
          },
        ]}
        onPress={() => {
          setSelectedLeft(item);
          void speak(item.fr, "fr-FR");
        }}
      >
        <ThemedText style={styles.vocabText}>{item.fr}</ThemedText>
      </TouchableOpacity>
    );
  };

  const renderRightItem = ({ item }: { item: KeyWordPair }) => {
    const isMatched = matchedIds.includes(item.id);
    const isSelected = selectedRight?.id === item.id;

    return (
      <TouchableOpacity
        disabled={isMatched || wrongPairFlash}
        style={[
          styles.vocabCard,
          { backgroundColor: Colors[mode].background },
          isSelected && {
            backgroundColor: Colors[mode].selectedBg,
            borderColor: wrongPairFlash ? "#DC2626" : Colors[mode].selectedBorder,
          },
          isMatched && {
            backgroundColor: Colors[mode].matchedBg,
            borderColor: Colors[mode].matchedBorder,
          },
        ]}
        onPress={() => {
          setSelectedRight(item);
          void speak(item.ar, "ar-MA");
        }}
      >
        <ThemedText style={[styles.vocabText, sharedGameStyles.arabicWordText]}>
          {item.ar}
        </ThemedText>
      </TouchableOpacity>
    );
  };

  if (keyWords.length === 0) return null;

  if (!hasAcceptedIntro) {
    return (
      <View style={styles.introStage}>
        {/* <ThemedText style={styles.introText}>{INTRO_MESSAGE}</ThemedText> */}

        <View style={styles.introRow}>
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

          <View style={styles.mascotBox}>
            <SvgAsset
              name="DinoBoyIdleSvg"
              width={mascotSize}
              height={mascotSize}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.vocabContainer}>
      <ThemedText style={styles.vocabSubHint}>
        Associe chaque paire pour te familiariser, puis appuie sur Continuer.
      </ThemedText>

      <View style={styles.gameBodyRow}>
         <View style={styles.vocabListsRow}>
          <FlatList
            data={leftWords}
            renderItem={renderLeftItem}
            keyExtractor={(item) => `vocab-fr-${cycleKey}-${item.id}`}
            style={styles.vocabColumnList}
          />
          <FlatList
            data={rightWords}
            renderItem={renderRightItem}
            keyExtractor={(item) => `vocab-ar-${cycleKey}-${item.id}`}
            style={styles.vocabColumnList}
          />
        </View>
        <View style={styles.rememberMascotBox}>
          <SvgAsset
            name="DinoBoyRememberingSvg"
            width={mascotSize}
            height={mascotSize}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  introStage: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
    paddingHorizontal: 16,
  },
  introText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4A4843",
    textAlign: "center",
    lineHeight: 26,
  },
  introRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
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
  vocabContainer: {
    flex: 1,
    width: "100%",
    paddingTop: 12,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  vocabSubHint: {
    fontSize: 13,
    color: "#8A867C",
    textAlign: "center",
    marginBottom: 10,
  },
  gameBodyRow: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  rememberMascotBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  vocabListsRow: {
    flex: 1,
    height: "100%",
    maxWidth: 400,
    flexDirection: "row",
    gap: 12,
  },
  vocabColumnList: {
    flex: 1,
  },
  vocabCard: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginVertical: 5,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: "#C8C3B6",
    alignItems: "center",
    justifyContent: "center",
    maxWidth: 200,
    height: 55,
  },
  vocabText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});