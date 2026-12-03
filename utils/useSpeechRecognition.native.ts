import { useCallback, useEffect, useRef, useState } from "react";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";

const ARABIC_RECOGNITION_LOCALE = "ar-SA";

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [partialText, setPartialText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(false);
  const listeningRef = useRef(false);
  const sessionActiveRef = useRef(false);
  const requestedListeningRef = useRef(false);
  const recognitionStartedRef = useRef(false);
  const startingRef = useRef(false);
  const hasFinalResultRef = useRef(false);
  const hasErrorRef = useRef(false);

  useSpeechRecognitionEvent("start", () => {
    recognitionStartedRef.current = true;
    if (!requestedListeningRef.current) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }

    listeningRef.current = true;
    sessionActiveRef.current = true;
    hasFinalResultRef.current = false;
    hasErrorRef.current = false;
    if (mountedRef.current) setIsListening(true);
  });

  useSpeechRecognitionEvent("end", () => {
    listeningRef.current = false;
    sessionActiveRef.current = false;
    recognitionStartedRef.current = false;
    if (
      !hasFinalResultRef.current &&
      !hasErrorRef.current &&
      mountedRef.current
    ) {
      setError("Aucune voix détectée ou phrase non comprise. Réessaie.");
    }
    if (mountedRef.current) setIsListening(false);
  });

  useSpeechRecognitionEvent("result", (event) => {
    const text = event.results[0]?.transcript?.trim() ?? "";

    if (event.isFinal) {
      hasFinalResultRef.current = Boolean(text);
      if (mountedRef.current) {
        setRecognizedText(text);
        setPartialText("");
        setError(text ? null : "Aucune voix détectée. Réessaie.");
      }
    } else if (mountedRef.current) {
      setPartialText(text);
    }
  });

  useSpeechRecognitionEvent("error", (event) => {
    listeningRef.current = false;
    sessionActiveRef.current = false;
    recognitionStartedRef.current = false;
    hasErrorRef.current = true;
    if (event.error === "aborted") {
      if (mountedRef.current) setIsListening(false);
      return;
    }

    if (mountedRef.current) {
      setIsListening(false);
      setError(
        event.message
          ? `La reconnaissance vocale a échoué : ${event.message}`
          : `La reconnaissance vocale a échoué (${event.error}). Vérifie l’autorisation du micro et réessaie.`
      );
    }
  });

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      const hadActiveSession = recognitionStartedRef.current;
      mountedRef.current = false;
      listeningRef.current = false;
      sessionActiveRef.current = false;
      requestedListeningRef.current = false;
      recognitionStartedRef.current = false;
      if (hadActiveSession) {
        try {
          ExpoSpeechRecognitionModule.abort();
        } catch (cleanupError) {
          console.error("Unable to clean up speech recognition.", cleanupError);
        }
      }
    };
  }, []);

  const startListening = useCallback(async () => {
    if (
      !mountedRef.current ||
      startingRef.current ||
      sessionActiveRef.current
    ) {
      return;
    }

    requestedListeningRef.current = true;
    startingRef.current = true;
    sessionActiveRef.current = true;
    setIsStarting(true);
    setRecognizedText("");
    setPartialText("");
    setError(null);
    hasFinalResultRef.current = false;
    hasErrorRef.current = false;

    try {
      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        throw new Error("L’autorisation du microphone est nécessaire.");
      }

      if (!mountedRef.current || !requestedListeningRef.current) {
        sessionActiveRef.current = false;
        return;
      }

      ExpoSpeechRecognitionModule.start({
        lang: ARABIC_RECOGNITION_LOCALE,
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
      });
      recognitionStartedRef.current = true;
    } catch (startError) {
      listeningRef.current = false;
      sessionActiveRef.current = false;
      recognitionStartedRef.current = false;
      hasErrorRef.current = true;
      const message =
        startError instanceof Error ? startError.message : String(startError);
      if (mountedRef.current) {
        setIsListening(false);
        setError(
          `Impossible de démarrer la reconnaissance vocale : ${message}`
        );
      }
    } finally {
      startingRef.current = false;
      if (mountedRef.current) setIsStarting(false);
    }
  }, []);

  const stopListening = useCallback(async () => {
    requestedListeningRef.current = false;

    if (startingRef.current && !recognitionStartedRef.current) {
      sessionActiveRef.current = false;
      return;
    }

    if (!recognitionStartedRef.current && !listeningRef.current) return;

    try {
      ExpoSpeechRecognitionModule.stop();
    } catch (stopError) {
      const message =
        stopError instanceof Error ? stopError.message : String(stopError);
      if (mountedRef.current) {
        setError(`Impossible d’arrêter la reconnaissance vocale : ${message}`);
      }
    }
  }, []);

  const resetRecognition = useCallback(() => {
    setRecognizedText("");
    setPartialText("");
    setError(null);
    hasFinalResultRef.current = false;
    hasErrorRef.current = false;
  }, []);

  return {
    error,
    isListening,
    isStarting,
    isSupported: true,
    recognizedText,
    partialText,
    resetRecognition,
    startListening,
    stopListening,
  };
}
