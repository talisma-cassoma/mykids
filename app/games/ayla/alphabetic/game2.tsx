import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Text } from "react-native";
import { IconVolume } from "@tabler/icons-react-native";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { GameHeader } from "@/components/Header";
import { useAyla } from "@/context/AylaContext";
import { Colors } from "@/constants/Colors";
import { TimerConverter, useSpeech } from "@/utils/lessons";
import { router } from "expo-router";

type SequenceItem = number | string;

type SequenceQuestion = {
    id: string;
    index: number;
    targetValue: SequenceItem;
};

// Hardcoded sequence input (swap to [0, 1, 2, ..., 10] for numbers)
const SEQUENCE_ITEMS: readonly SequenceItem[] = [
    "A", "B", "C", "D", 
    // "E", "F", "G", "H", "I", "J", "K", "L", "M",
    // "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
];

const GAME_MODE: "numbers" | "letters" = "letters";
const TOTAL_QUESTIONS = SEQUENCE_ITEMS.length;
const ROUND_TIME_MS = 10000; // Increased timer for kids learning

function shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }
    return copy;
}

function formatSpeechText(value: SequenceItem): string {
    if (value === 8) {
        return "huite";
    }
    return `${value}`;
}

// Generate options containing the correct item + 3 distractors from the sequence
function createOptions(correctAnswer: SequenceItem, sequence: readonly SequenceItem[]): SequenceItem[] {
    const correctIndex = sequence.indexOf(correctAnswer);
    const optionSet = new Set<SequenceItem>([correctAnswer]);
    const targetCount = Math.min(4, sequence.length);

    let guard = 0;
    while (optionSet.size < targetCount && guard < 100) {
        guard += 1;

        if (correctIndex !== -1) {
            const adjustment = Math.floor(Math.random() * 3) + 1;
            const direction = Math.random() < 0.5 ? -1 : 1;
            const candidateIndex = correctIndex + direction * adjustment;

            if (candidateIndex >= 0 && candidateIndex < sequence.length) {
                optionSet.add(sequence[candidateIndex]);
                continue;
            }
        }

        const fallbackIndex = Math.floor(Math.random() * sequence.length);
        optionSet.add(sequence[fallbackIndex]);
    }

    return shuffle(Array.from(optionSet));
}

export default function SequenceGameScreen() {
    const { nextStage, setGameScore, mode } = useAyla();
    const { speak } = useSpeech();

    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [wrongAnswers, setWrongAnswers] = useState(0);
    const [question, setQuestion] = useState<SequenceQuestion | null>(null);
    const [options, setOptions] = useState<SequenceItem[]>([]);
    const [timeLeft, setTimeLeft] = useState(ROUND_TIME_MS);
    const [isPaused, setIsPaused] = useState(false);
    const [hasFinished, setHasFinished] = useState(false);
    const [statusText, setStatusText] = useState<string>("Ready?");
    const [answerLocked, setAnswerLocked] = useState(false);
    const [selectedAnswer, setSelectedAnswer] = useState<SequenceItem | null>(null);
    const [revealAnswer, setRevealAnswer] = useState(false);

    const startTimeRef = useRef<number | null>(null);

    const gameTitle = useMemo(() => {
        const first = SEQUENCE_ITEMS[0];
        const last = SEQUENCE_ITEMS[SEQUENCE_ITEMS.length - 1];
        if (GAME_MODE === "letters") {
            return `Apprendre l'alphabet: ${first} à ${last}`;
        }
        return `Apprendre à compter: ${first} à ${last}`;
    }, []);

    const resetTimer = useCallback(() => {
        startTimeRef.current = Date.now();
        setTimeLeft(ROUND_TIME_MS);
    }, []);

    const speakTargetValue = useCallback(async (value: SequenceItem) => {
        await speak(formatSpeechText(value), "fr-FR");
    }, [speak]);

    const loadQuestionAtIndex = useCallback(async (index: number) => {
        if (index < 0 || index >= SEQUENCE_ITEMS.length) {
            return;
        }

        const targetValue = SEQUENCE_ITEMS[index];
        const nextQuestion: SequenceQuestion = {
            id: `seq-${index}-${String(targetValue)}`,
            index,
            targetValue,
        };

        setQuestion(nextQuestion);
        setOptions(createOptions(targetValue, SEQUENCE_ITEMS));
        setStatusText(GAME_MODE === "letters" ? "Quelle lettre?" : "Combien?");
        setAnswerLocked(false);
        setSelectedAnswer(null);
        setRevealAnswer(false);
        resetTimer();

        await speakTargetValue(targetValue);
    }, [resetTimer, speakTargetValue]);

    const finishGame = useCallback((finalScore: number) => {
        if (hasFinished) {
            return;
        }

        setHasFinished(true);
        setGameScore((prev) => [
            ...prev,
            {
                score: `${finalScore}/${TOTAL_QUESTIONS} · erreurs: ${wrongAnswers}`,
                name: gameTitle,
                duration: TimerConverter(Math.max(1, Math.round(finalScore * 4))),
            },
        ]);
        router.replace("/games/ayla/alphabetic/game3");
        //nextStage();
    }, [gameTitle, hasFinished, nextStage, setGameScore, wrongAnswers]);

    const handleAnswer = useCallback(async (value: SequenceItem) => {
        if (!question || answerLocked || hasFinished) {
            return;
        }

        setAnswerLocked(true);
        setSelectedAnswer(value);
        setRevealAnswer(true);

        const isCorrect = value === question.targetValue;

        if (isCorrect) {
            const nextScore = score + 1;
            const nextIndex = currentIndex + 1;

            setStatusText("Bravo!");
            await speak("Bravo!", "fr-FR");
            setScore(nextScore);

            if (nextIndex >= SEQUENCE_ITEMS.length) {
                finishGame(nextScore);
                return;
            }

            setCurrentIndex(nextIndex);
            setTimeout(() => {
                setStatusText("Suivant!");
                loadQuestionAtIndex(nextIndex);
            }, 800);
            return;
        }

        setStatusText("Essaie encore!");
        setWrongAnswers((prev) => prev + 1);
        await speak("Faux", "fr-FR");

        // Repeat the same item on mistake so the child masters the sequence
        setTimeout(() => {
            loadQuestionAtIndex(currentIndex);
        }, 800);
    }, [answerLocked, currentIndex, finishGame, hasFinished, loadQuestionAtIndex, question, score, speak]);

    const handleTimeout = useCallback(async () => {
        if (!question || answerLocked || hasFinished) {
            return;
        }

        setAnswerLocked(true);
        setSelectedAnswer(null);
        setRevealAnswer(true);
        setStatusText("Temps écoulé!");
        setWrongAnswers((prev) => prev + 1);
        await speak("Oupsi", "fr-FR");

        setTimeout(() => {
            loadQuestionAtIndex(currentIndex);
        }, 350);
    }, [answerLocked, currentIndex, hasFinished, loadQuestionAtIndex, question, speak]);

    useEffect(() => {
        if (!question || isPaused || hasFinished) {
            return;
        }

        const interval = setInterval(() => {
            if (!startTimeRef.current) {
                startTimeRef.current = Date.now();
            }

            const elapsed = Date.now() - startTimeRef.current;
            const remaining = Math.max(0, ROUND_TIME_MS - elapsed);
            setTimeLeft(remaining);

            if (remaining <= 0) {
                clearInterval(interval);
                handleTimeout();
            }
        }, 50);

        return () => clearInterval(interval);
    }, [question, isPaused, hasFinished, handleTimeout]);

    useEffect(() => {
        if (!question && SEQUENCE_ITEMS.length > 0) {
            loadQuestionAtIndex(0);
        }
    }, [loadQuestionAtIndex, question]);

    const handleToggle = () => {
        setIsPaused((prev) => !prev);
        if (isPaused) {
            resetTimer();
        }
    };

    if (!question) {
        return (
            <ThemedSafeAreaView>
                <GameHeader
                    gameDescription={gameTitle}
                    trophiesCount={0}
                    //coinsCount={45}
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
            </ThemedSafeAreaView>
        );
    }

    return (
        <ThemedSafeAreaView>
            <GameHeader
                gameDescription={gameTitle}
                trophiesCount={0}
                //coinsCount={45}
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

            <View style={styles.board}>
                <View style={styles.questionCard}>
                    <View style={styles.promptContainer}>
                        <Text style={[styles.prompt, { color: Colors[mode].text }]}>
                            {/* {question.targetValue} */}
                        </Text>
                        <TouchableOpacity
                            style={styles.volumeButton}
                            activeOpacity={0.7}
                            onPress={() => speakTargetValue(question.targetValue)}
                        >
                            <IconVolume size={36} color={Colors[mode].text} />
                        </TouchableOpacity>
                    </View>

                    <Text style={[styles.statusText, { color: Colors[mode].text }]}>
                        {statusText}
                    </Text>
                    <Text style={[styles.mistakeText, { color: Colors[mode].text }]}>
                        Erreurs: {wrongAnswers}
                    </Text>
                </View>

                <View style={styles.optionsGrid}>
                    {options.map((value) => {
                        const isCorrectOption = revealAnswer && value === question.targetValue;
                        const isSelectedWrong = revealAnswer && selectedAnswer === value && !isCorrectOption;

                        return (
                            <TouchableOpacity
                                key={`${question.id}-${String(value)}`}
                                activeOpacity={0.8}
                                style={[
                                    styles.optionButton,
                                    {
                                        backgroundColor: Colors[mode].background,
                                        borderColor: isCorrectOption
                                            ? "#22c55e"
                                            : isSelectedWrong
                                                ? "#ef4444"
                                                : "#9ca3af",
                                        borderWidth: isCorrectOption || isSelectedWrong ? 3 : 1,
                                    },
                                ]}
                                onPress={() => handleAnswer(value)}
                                disabled={answerLocked || isPaused || hasFinished}
                            >
                                <Text style={[styles.optionText, { color: Colors[mode].text }]}>
                                    {value}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>
        </ThemedSafeAreaView>
    );
}

const styles = StyleSheet.create({
    board: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    questionCard: {
        width: "100%",
        maxWidth: 520,
        backgroundColor: "rgba(255,255,255,0.08)",
        borderRadius: 20,
        paddingVertical: 24,
        paddingHorizontal: 20,
        alignItems: "center",
        marginBottom: 24,
    },
    promptContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
    },
    prompt: {
        fontSize: 64,
        fontWeight: "800",
        textAlign: "center",
    },
    volumeButton: {
        padding: 10,
        borderRadius: 50,
        backgroundColor: "rgba(255,255,255,0.12)",
    },
    statusText: {
        marginTop: 12,
        fontSize: 18,
        fontWeight: "600",
        opacity: 0.8,
    },
    mistakeText: {
        marginTop: 8,
        fontSize: 14,
        fontWeight: "700",
        opacity: 0.9,
    },
    optionsGrid: {
        width: "100%",
        maxWidth: 520,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: 12,
    },
    optionButton: {
        width: "46%",
        minHeight: 64,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#ccc",
        justifyContent: "center",
        alignItems: "center",
        padding: 12,
    },
    optionText: {
        fontSize: 32,
        fontWeight: "700",
    },
});