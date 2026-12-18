import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { IconArrowNarrowRight } from "@tabler/icons-react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { GameHeader } from "@/components/Header";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { ThemedText } from "@/components/ThemedText";
import { useYachane } from "@/context/YachaneContext";
import type { SentenceCycleItem } from "./gameTypes";
import { TimerConverter } from "@/utils/lessons";
import { SentenceBuilderStep } from "./SentenceBuilderStep";
import { VocabPresentationStep } from "./VocabPresentationStep";
import { VocabStep } from "./VocabStep";
import {
  INITIAL_HEALTH_POINTS,
  buildSentenceCycles,
  logSentenceTranslations,
  StepPhase,
} from "./gameTypes";

export default function VocabularySentenceCycleScreen() {
  const {
    nextStage,
    setGameScore,
    selectedTexts,
    selectedVocaluries,
  } = useYachane();

  const sentenceCycles = useMemo(
    () => buildSentenceCycles(selectedTexts, selectedVocaluries),
    [selectedTexts, selectedVocaluries]
  );

  const [cycleIndex, setCycleIndex] = useState<number>(0);
  const [stepPhase, setStepPhase] = useState<StepPhase>("presentation");
  const [healthPoints, setHealthPoints] = useState<number>(
    INITIAL_HEALTH_POINTS
  );
  const [totalMistakes, setTotalMistakes] = useState<number>(0);
  const [time, setTime] = useState<number>(0);
  const [isAllCyclesComplete, setIsAllCyclesComplete] = useState<boolean>(false);

  // Estado reportado por "presentation"
  const [presentationIndex, setPresentationIndex] = useState<number>(0);
  const [isPresentationComplete, setIsPresentationComplete] =
    useState<boolean>(false);

  // Estado reportado por "vocab"
  const [vocabMatchedCount, setVocabMatchedCount] = useState<number>(0);
  const [vocabTotalCount, setVocabTotalCount] = useState<number>(0);
  const [isVocabComplete, setIsVocabComplete] = useState<boolean>(false);

  // Estado reportado por "sentence"
  const [isSentenceComplete, setIsSentenceComplete] = useState<boolean>(false);
  const [isSentenceLocked, setIsSentenceLocked] = useState<boolean>(false);

  const currentCycle: SentenceCycleItem = sentenceCycles[cycleIndex] ??
    sentenceCycles[0] ?? {
      id: "empty",
      title: "",
      keyWords: [],
      arabicChunkGroups: [],
      chunkFrenchTranslations: [],
      groupRealSenseTranslations: [],
    };

    useEffect(() => {
      setStepPhase(currentCycle.keyWords.length === 0 ? "sentence" : "presentation");
    setPresentationIndex(0);
    setIsPresentationComplete(currentCycle.keyWords.length === 0);
    setVocabMatchedCount(0);
    setVocabTotalCount(currentCycle.keyWords.length);
    setIsVocabComplete(currentCycle.keyWords.length === 0);
    setIsSentenceComplete(false);
    setIsSentenceLocked(false);
  }, [currentCycle, sentenceCycles]);

  useEffect(() => {
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      void logSentenceTranslations(sentenceCycles);
    }
  }, [sentenceCycles]);

  useEffect(() => {
    if (isAllCyclesComplete) return;

    const interval = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isAllCyclesComplete]);

  const handleMistake = useCallback(() => {
    setTotalMistakes((prev) => prev + 1);
    setHealthPoints((prev) => Math.max(0, prev - 1));
  }, []);

  const handlePresentationProgressChange = useCallback(
    (currentIdx: number) => {
      setPresentationIndex(currentIdx);
    },
    []
  );

  const handleVocabProgressChange = useCallback(
    (matchedCount: number, totalCount: number) => {
      setVocabMatchedCount(matchedCount);
      setVocabTotalCount(totalCount);
    },
    []
  );

  const handleSentenceCompleted = useCallback(() => {
    setIsSentenceComplete(true);
    setGameScore((prev) => [
      ...prev,
      {
        score: `${currentCycle.keyWords.length}/${currentCycle.keyWords.length} mots · erreurs: ${totalMistakes}`,
        name: `${currentCycle.title} (${cycleIndex + 1}/${sentenceCycles.length})`,
        duration: TimerConverter(Math.max(1, time)),
      },
    ]);
  }, [
    currentCycle.keyWords.length,
    currentCycle.title,
    cycleIndex,
    sentenceCycles.length,
    setGameScore,
    time,
    totalMistakes,
  ]);

  const handleCycleContinue = useCallback(() => {
    if (stepPhase === "presentation") {
      if (!isPresentationComplete) return;
      setStepPhase("vocab");
      return;
    }

    if (stepPhase === "vocab") {
      if (!isVocabComplete) return;
      setStepPhase("sentence");
      return;
    }

    if (!isSentenceComplete || isSentenceLocked) return;

    if (cycleIndex + 1 < sentenceCycles.length) {
      setCycleIndex((prev) => prev + 1);
    } else {
      setIsAllCyclesComplete(true);
      nextStage();
    }
  }, [
    cycleIndex,
    isPresentationComplete,
    isSentenceComplete,
    isSentenceLocked,
    isVocabComplete,
    nextStage,
    sentenceCycles.length,
    stepPhase,
  ]);

  const canPressContinue =
    stepPhase === "presentation"
      ? isPresentationComplete
      : stepPhase === "vocab"
      ? isVocabComplete
      : isSentenceComplete && !isSentenceLocked;

  const phaseLabel =
    stepPhase === "presentation"
      ? "Présentation du vocabulaire"
      : stepPhase === "vocab"
      ? "Découverte des mots"
      : "Construction de la phrase";

  const headerScoreCurrent =
    stepPhase === "presentation"
      ? presentationIndex
      : stepPhase === "vocab"
      ? vocabMatchedCount
      : isSentenceComplete
      ? currentCycle.keyWords.length
      : 0;

  const headerScoreTotal = currentCycle.keyWords.length;

  if (sentenceCycles.length === 0) return null;

  return (
    <GestureHandlerRootView style={styles.rootView}>
      <ThemedSafeAreaView
        darkColor="#1E1D1D"
        style={styles.safeArea}
      >
        <GameHeader
          progressBar={{
            isActive: true,
          }}
          timer={{
            isActive: true,
            mode: "increasing",
            time,
          }}
          score={{
            isActive: true,
            current: headerScoreCurrent,
            total: headerScoreTotal,
          }}
          HealthPoints={{
            isActive: true,
            current: healthPoints,
            total: INITIAL_HEALTH_POINTS,
          }}
          trophiesCount={5}
          coinsCount={4}
          settingsRoute="/games/yachane/settings/SettingsScreen"
          scoringRoute="/games/yachane/EndScreen"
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
        />

        {stepPhase === "presentation" ? (
          <VocabPresentationStep
            cycleKey={currentCycle.id}
            keyWords={currentCycle.keyWords}
            onProgressChange={handlePresentationProgressChange}
            onAllWordsShownChange={setIsPresentationComplete}
          />
        ) : stepPhase === "vocab" ? (
          <VocabStep
            cycleKey={currentCycle.id}
            keyWords={currentCycle.keyWords}
            onMistake={handleMistake}
            onProgressChange={handleVocabProgressChange}
            onCompleteChange={setIsVocabComplete}
          />
        ) : (
          <SentenceBuilderStep
            cycle={currentCycle}
            onMistake={handleMistake}
            onSentenceCompleted={handleSentenceCompleted}
            onInteractionLockChange={setIsSentenceLocked}
          />
        )}

        <View style={styles.footerContainer}>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!canPressContinue}
            onPress={handleCycleContinue}
            style={[
              styles.continueButton,
              !canPressContinue && styles.continueButtonDisabled,
            ]}
          >
            <ThemedText style={styles.continueButtonText}>Continuer</ThemedText>
            <IconArrowNarrowRight size={20} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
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
    paddingTop: 6,
  },
  footerContainer: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 14,
  },
  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#141414",
    paddingVertical: 11,
    paddingHorizontal: 26,
    borderRadius: 24,
  },
  continueButtonDisabled: {
    opacity: 0.45,
  },
  continueButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});