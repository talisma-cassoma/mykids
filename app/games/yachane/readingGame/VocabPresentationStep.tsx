import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { IconChevronRight, IconVolume } from "@tabler/icons-react-native";

import { SvgAsset } from "@/components/SvgAssets";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useYachane } from "@/context/YachaneContext";
import { useSpeech } from "@/utils/lessons";
import { KeyWordPair } from "./gameTypes";

interface VocabPresentationStepProps {
  cycleKey: string;
  keyWords: KeyWordPair[];
  onProgressChange: (currentIndex: number, totalCount: number) => void;
  onAllWordsShownChange: (allShown: boolean) => void;
}

const INTRO_MESSAGE =
  "Voici quelques mot que tu dois apprendre, tu est pret, click ok";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function VocabPresentationStep({
  cycleKey,
  keyWords,
  onProgressChange,
  onAllWordsShownChange,
}: VocabPresentationStepProps) {
  const { mode } = useYachane();
  const { speak, stop } = useSpeech();
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;
  const mascotSize = isTablet ? 230 : 185;

  const [hasAcceptedIntro, setHasAcceptedIntro] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [hasShownAllWords, setHasShownAllWords] = useState<boolean>(false);
  const [repeatCount, setRepeatCount] = useState<number>(0);

  // Incrementa a cada novo ciclo ou transição para cancelar sequências antigas
  const runIdRef = useRef<number>(0);
  const introSpokenRef = useRef<boolean>(false);

  const currentWord = keyWords[currentIndex] ?? keyWords[0];

  const cancelActiveSpeech = useCallback(() => {
    runIdRef.current += 1;
    stop();
  }, [stop]);

  // Reinicia o estado ao mudar cycleKey ou a lista de palavras
  useEffect(() => {
    cancelActiveSpeech();
    introSpokenRef.current = false;

    const isEmpty = keyWords.length === 0;
    setHasAcceptedIntro(isEmpty);
    setCurrentIndex(0);
    setRepeatCount(0);
    setHasShownAllWords(isEmpty);

    onAllWordsShownChange(isEmpty);
    onProgressChange(0, keyWords.length);
  }, [cycleKey, keyWords.length, onAllWordsShownChange, onProgressChange, cancelActiveSpeech]);

  // Limpa qualquer áudio ao desmontar o componente
  useEffect(() => {
    return () => {
      cancelActiveSpeech();
    };
  }, [cancelActiveSpeech]);

  // Etapa 1: fala a introdução antes de mostrar qualquer palavra
  useEffect(() => {
    if (hasAcceptedIntro || keyWords.length === 0 || introSpokenRef.current) {
      return;
    }

    introSpokenRef.current = true;
    const activeRunId = ++runIdRef.current;

    void (async () => {
      try {
        await speak(INTRO_MESSAGE, "fr-FR");
      } catch {
        // Ignora falhas pontuais de TTS para não travar a UI
      }
      if (runIdRef.current !== activeRunId) return;
    })();
  }, [hasAcceptedIntro, keyWords.length, speak]);

  const handleConfirmIntro = useCallback(() => {
    if (keyWords.length === 0) {
      setHasAcceptedIntro(true);
      setHasShownAllWords(true);
      onAllWordsShownChange(true);
      return;
    }

    cancelActiveSpeech();
    setHasAcceptedIntro(true);
    setCurrentIndex(0);
    setRepeatCount(0);
    setHasShownAllWords(false);
    onAllWordsShownChange(false);
    onProgressChange(0, keyWords.length);
  }, [
    keyWords.length,
    onAllWordsShownChange,
    onProgressChange,
    cancelActiveSpeech,
  ]);

  // Etapa 2: apresenta a palavra atual, repete 3 vezes e avança automaticamente
  const runWordSequence = useCallback(
    async (word: KeyWordPair, index: number, activeRunId: number) => {
      setRepeatCount(1);

      const introSentence = `Ce mot veut dire ${word.fr}`;
      try {
        await speak(introSentence, "fr-FR");
      } catch {
        // Continua a sequência mesmo se a frase introdutória falhar
      }
      if (runIdRef.current !== activeRunId) return;

      // 3 repetições da palavra em árabe
      for (let rep = 1; rep <= 3; rep += 1) {
        if (runIdRef.current !== activeRunId) return;
        setRepeatCount(rep);

        try {
          await speak(word.ar, "ar-MA");
        } catch {
          // Continua para a próxima repetição
        }

        if (runIdRef.current !== activeRunId) return;
        await delay(900);
      }

      if (runIdRef.current !== activeRunId) return;

      // Pausa curta antes de avançar para a próxima palavra
      await delay(600);
      if (runIdRef.current !== activeRunId) return;

      const nextIndex = index + 1;
      if (nextIndex < keyWords.length) {
        setCurrentIndex(nextIndex);
        setRepeatCount(0);
        onProgressChange(nextIndex, keyWords.length);
      } else {
        setRepeatCount(3);
        setHasShownAllWords(true);
        onProgressChange(keyWords.length, keyWords.length);
        onAllWordsShownChange(true);
      }
    },
    [keyWords.length, onAllWordsShownChange, onProgressChange, speak]
  );

  useEffect(() => {
    if (!hasAcceptedIntro || hasShownAllWords || !currentWord) {
      return;
    }

    const activeRunId = ++runIdRef.current;
    void runWordSequence(currentWord, currentIndex, activeRunId);

    return () => {
      if (runIdRef.current === activeRunId) {
        runIdRef.current += 1;
      }
    };
  }, [hasAcceptedIntro, hasShownAllWords, currentWord, currentIndex, runWordSequence]);

  const handleManualReplay = useCallback(() => {
    if (!currentWord) return;
    cancelActiveSpeech();
    const activeRunId = ++runIdRef.current;
    void runWordSequence(currentWord, currentIndex, activeRunId);
  }, [currentWord, currentIndex, cancelActiveSpeech, runWordSequence]);

  if (!currentWord) return null;

  return (
    <View style={styles.container}>
      {!hasAcceptedIntro ? (
        /* Tela inicial antes de "D'accord": sem palavras, mascote Idle + botão D'accord */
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
      ) : (
        /* Apresentação automática das palavras após "D'accord" */
        <>
          <View style={styles.audioRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleManualReplay}
              style={[styles.audioButton, { borderColor: Colors[mode].text }]}
            >
              <IconVolume size={26} color={Colors[mode].text} strokeWidth={2} />
            </TouchableOpacity>
            {/* <ThemedText style={styles.promptText}>
              {hasShownAllWords
                ? "Tous les mots ont été présentés. Appuie sur Continuer."
                : `Répétition ${Math.max(repeatCount, 1)} / 3`}
            </ThemedText> */}
          </View>

          <View style={styles.stageRow}>
            <View style={styles.wordColumn}>
              <View style={styles.arabicBox}>
                <ThemedText
                  style={[
                    styles.arabicText,
                    isTablet && styles.arabicTextTablet,
                  ]}
                >
                  {currentWord.ar}
                </ThemedText>
              </View>
              <ThemedText
                style={[styles.frenchText, isTablet && styles.frenchTextTablet]}
              >
                {currentWord.fr}
              </ThemedText>
            </View>

            <View style={styles.mascotBox}>
              <SvgAsset
                name="DinoBoyIndicatingSvg"
                width={mascotSize}
                height={mascotSize}
              />
            </View>
          </View>

          {/* <View style={styles.statusSlot}>
            {hasShownAllWords ? (
              <ThemedText style={styles.completedHint}>
                Prêt pour la suite !
              </ThemedText>
            ) : (
              <ThemedText style={styles.autoHint}>
                Lecture automatique (3x) • {currentIndex + 1}/{keyWords.length}
              </ThemedText>
            )}
          </View> */}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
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
  audioRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 12,
  },
  audioButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  promptText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#8E8A82",
    flexShrink: 1,
  },
  stageRow: {
    flex:1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 8,
  },
  wordColumn: {
    alignItems: "center",
    gap: 10,
  },
  arabicBox: {
    minWidth: 118,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#34C759",
    //backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  arabicText: {
    fontSize: 30,
    lineHeight: 44,
    fontWeight: "700",
    //color: "#141414",
    writingDirection: "rtl",
  },
  arabicTextTablet: {
    fontSize: 36,
    lineHeight: 52,
  },
  frenchText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#9E9A92",
    textAlign: "center",
  },
  frenchTextTablet: {
    fontSize: 26,
  },
  mascotBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  statusSlot: {
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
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
  autoHint: {
    fontSize: 13,
    fontWeight: "600",
    color: "#8E8A82",
    textAlign: "center",
  },
  completedHint: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6C7A68",
    textAlign: "center",
  },
});