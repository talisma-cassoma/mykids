import { useCallback, useState } from "react";
import {
  getVoiceAppContext,
  logVoiceDiagnostic,
} from "./voiceDiagnostics";

logVoiceDiagnostic("module.initialized", {
  ...getVoiceAppContext(),
  nativeModuleAvailable: false,
  platformSupported: false,
  reason: "The web fallback does not use a native speech recognition module.",
});

export function useSpeechRecognition() {
  const [error, setError] = useState<string | null>(null);

  const startListening = useCallback(async () => {
    logVoiceDiagnostic("recognition.start_unavailable", {
      platform: "web",
    });
    setError("La reconnaissance vocale n’est pas disponible sur cette plateforme.");
  }, []);

  const stopListening = useCallback(async () => {
    logVoiceDiagnostic("recognition.stop_unavailable", {
      platform: "web",
    });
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
