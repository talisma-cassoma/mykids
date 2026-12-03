import { useCallback, useState } from "react";

export function useSpeechRecognition() {
  const [error, setError] = useState<string | null>(null);

  const startListening = useCallback(async () => {
    setError("La reconnaissance vocale n’est pas disponible sur cette plateforme.");
  }, []);

  const stopListening = useCallback(async () => {
    setError("La reconnaissance vocale n’est pas disponible sur cette plateforme.");
  }, []);
  const resetRecognition = useCallback(() => setError(null), []);

  return {
    error,
    isListening: false,
    isStarting: false,
    isSupported: false,
    recognizedText: "",
    partialText: "",
    resetRecognition,
    startListening,
    stopListening,
  };
}
