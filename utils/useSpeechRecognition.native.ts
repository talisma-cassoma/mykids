import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import {
  areVoiceDiagnosticsEnabled,
  areVoiceTranscriptDiagnosticsEnabled,
  getVoiceAppContext,
  logVoiceDiagnostic,
  logVoiceDiagnosticError,
} from "./voiceDiagnostics";

const ARABIC_RECOGNITION_LOCALE = "ar-SA";
const RECOGNITION_OPTIONS = {
  lang: ARABIC_RECOGNITION_LOCALE,
  interimResults: true,
  continuous: false,
  maxAlternatives: 1,
} as const;
const START_HANDSHAKE_TIMEOUT_MS = 4500;

type RecognitionState =
  | "idle"
  | "initializing"
  | "requesting_permissions"
  | "ready"
  | "listening"
  | "processing"
  | "result_received"
  | "stopping"
  | "stopped"
  | "error";

let nextSessionNumber = 0;

function getNativeRecognitionAvailability(): boolean {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;

  try {
    return (
      typeof ExpoSpeechRecognitionModule.start === "function" &&
      typeof ExpoSpeechRecognitionModule.isRecognitionAvailable === "function" &&
      ExpoSpeechRecognitionModule.isRecognitionAvailable()
    );
  } catch (error) {
    logVoiceDiagnosticError(
      "capability.recognition_availability_failed",
      error,
      { capability: "isRecognitionAvailable" }
    );
    return false;
  }
}

function logModuleInitialization(): void {
  let nativeModuleAvailable = false;
  let recognitionAvailable = false;
  let moduleCheckError: unknown;
  const platformSupported = Platform.OS === "ios" || Platform.OS === "android";

  try {
    nativeModuleAvailable =
      typeof ExpoSpeechRecognitionModule.start === "function" &&
      typeof ExpoSpeechRecognitionModule.requestPermissionsAsync === "function";
    recognitionAvailable =
      nativeModuleAvailable &&
      typeof ExpoSpeechRecognitionModule.isRecognitionAvailable === "function" &&
      ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch (error) {
    moduleCheckError = error;
  }

  logVoiceDiagnostic("module.initialized", {
    ...getVoiceAppContext(),
    nativeModuleAvailable,
    recognitionAvailable,
    platformSupported,
    library: "expo-speech-recognition",
    libraryVersion: "3.1.3",
  });

  if (moduleCheckError) {
    logVoiceDiagnosticError(
      "module.availability_check_failed",
      moduleCheckError,
      getVoiceAppContext()
    );
  }
}

logModuleInitialization();

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [partialText, setPartialText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(
    getNativeRecognitionAvailability
  );

  const mountedRef = useRef(false);
  const listeningRef = useRef(false);
  const sessionActiveRef = useRef(false);
  const requestedListeningRef = useRef(false);
  const recognitionStartedRef = useRef(false);
  const startCallIssuedRef = useRef(false);
  const startingRef = useRef(false);
  const hasFinalResultRef = useRef(false);
  const hasErrorRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);
  const stateRef = useRef<RecognitionState>("idle");
  const lastLifecycleEventRef = useRef<string | null>(null);
  const startHandshakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const clearStartHandshakeTimeout = () => {
    if (startHandshakeTimeoutRef.current !== null) {
      clearTimeout(startHandshakeTimeoutRef.current);
      startHandshakeTimeoutRef.current = null;
    }
  };

  const transitionTo = (state: RecognitionState, reason: string) => {
    const previousState = stateRef.current;
    stateRef.current = state;
    if (previousState !== state) {
      logVoiceDiagnostic(
        "state.transition",
        { from: previousState, to: state, reason },
        sessionIdRef.current
      );
    }
  };

  const logLifecycleEvent = (
    eventName: string,
    payload: Record<string, unknown> = {}
  ) => {
    const previousEvent = lastLifecycleEventRef.current;
    if (eventName !== "error") lastLifecycleEventRef.current = eventName;
    logVoiceDiagnostic(
      "recognition.event",
      {
        eventName,
        currentState: stateRef.current,
        lastSuccessfullyReceivedEvent:
          eventName === "error" ? previousEvent : lastLifecycleEventRef.current,
        payload,
      },
      sessionIdRef.current
    );
  };

  useSpeechRecognitionEvent("start", () => {
    clearStartHandshakeTimeout();
    logLifecycleEvent("start");
    recognitionStartedRef.current = true;
    startCallIssuedRef.current = false;
    if (!requestedListeningRef.current) {
      listeningRef.current = false;
      sessionActiveRef.current = false;
      recognitionStartedRef.current = false;
      hasErrorRef.current = true;
      logVoiceDiagnostic(
        "recognition.unexpected_start",
        { reason: "Listening was no longer requested when start arrived." },
        sessionIdRef.current
      );
      transitionTo("stopping", "unexpected native start after cancellation");
      try {
        ExpoSpeechRecognitionModule.abort();
        logVoiceDiagnostic(
          "recognition.unexpected_start_abort_called",
          { reason: "A native start arrived after its session was cancelled." },
          sessionIdRef.current
        );
      } catch (error) {
        transitionTo("error", "stop after unexpected start threw");
        logVoiceDiagnosticError(
          "recognition.unexpected_start_abort_failed",
          error,
          { currentState: stateRef.current },
          sessionIdRef.current
        );
      }
      if (mountedRef.current) setIsListening(false);
      return;
    }

    listeningRef.current = true;
    sessionActiveRef.current = true;
    hasFinalResultRef.current = false;
    hasErrorRef.current = false;
    transitionTo("listening", "native start event");
    if (mountedRef.current) setIsListening(true);
  });

  useSpeechRecognitionEvent("end", () => {
    clearStartHandshakeTimeout();
    logLifecycleEvent("end");
    listeningRef.current = false;
    sessionActiveRef.current = false;
    recognitionStartedRef.current = false;
    startCallIssuedRef.current = false;
    startingRef.current = false;
    requestedListeningRef.current = false;
    if (mountedRef.current) setIsStarting(false);
    transitionTo("stopped", "native end event");
    if (
      !hasFinalResultRef.current &&
      !hasErrorRef.current &&
      mountedRef.current
    ) {
      logVoiceDiagnostic(
        "recognition.ended_without_final_result",
        { interpretation: "Existing UI behavior reports no voice or no understood phrase." },
        sessionIdRef.current
      );
      setError("Aucune voix détectée ou phrase non comprise. Réessaie.");
    }
    if (mountedRef.current) setIsListening(false);
  });

  useSpeechRecognitionEvent("result", (event) => {
    const firstResult = event.results[0];
    const text = firstResult?.transcript?.trim() ?? "";
    const alternatives = event.results.map((result) => ({
      confidence: result.confidence,
      transcriptEmpty: result.transcript.trim().length === 0,
      ...(areVoiceTranscriptDiagnosticsEnabled()
        ? { transcript: result.transcript }
        : { transcriptOmitted: true }),
    }));

    logLifecycleEvent("result", {
      isFinal: event.isFinal,
      transcriptEmpty: text.length === 0,
      alternativeCount: event.results.length,
      confidence: firstResult?.confidence ?? null,
      alternatives,
    });

    if (event.isFinal) {
      hasFinalResultRef.current = Boolean(text);
      transitionTo("result_received", "final recognition result");
      if (mountedRef.current) {
        setRecognizedText(text);
        setPartialText("");
        setError(text ? null : "Aucune voix détectée. Réessaie.");
      }
    } else {
      if (stateRef.current !== "listening") {
        transitionTo("processing", "interim recognition result");
      }
      if (mountedRef.current) setPartialText(text);
    }
  });

  useSpeechRecognitionEvent("error", (event) => {
    clearStartHandshakeTimeout();
    const lastSuccessfullyReceivedEvent = lastLifecycleEventRef.current;
    listeningRef.current = false;
    sessionActiveRef.current = false;
    recognitionStartedRef.current = false;
    startCallIssuedRef.current = false;
    startingRef.current = false;
    requestedListeningRef.current = false;
    if (mountedRef.current) setIsStarting(false);
    hasErrorRef.current = true;
    logLifecycleEvent("error", {
      errorCode: event.error,
      errorMessage: event.message,
      platformErrorCode: event.code ?? null,
      currentState: stateRef.current,
      lastSuccessfullyReceivedEvent,
      stack: null,
    });

    if (event.error === "aborted") {
      transitionTo("stopped", "recognition was aborted");
      if (mountedRef.current) setIsListening(false);
      return;
    }

    transitionTo("error", `native error: ${event.error}`);
    if (mountedRef.current) {
      setIsListening(false);
      setError(
        event.message
          ? `La reconnaissance vocale a échoué : ${event.message}`
          : `La reconnaissance vocale a échoué (${event.error}). Vérifie l’autorisation du micro et réessaie.`
      );
    }
  });

  useSpeechRecognitionEvent("audiostart", (event) => {
    logLifecycleEvent("audiostart", {
      recordingUriPresent: Boolean(event.uri),
    });
  });

  useSpeechRecognitionEvent("audioend", (event) => {
    logLifecycleEvent("audioend", {
      recordingUriPresent: Boolean(event.uri),
    });
  });

  useSpeechRecognitionEvent("speechstart", () => {
    logLifecycleEvent("speechstart");
    if (stateRef.current !== "listening") {
      transitionTo("listening", "native speechstart event");
    }
  });

  useSpeechRecognitionEvent("speechend", () => {
    logLifecycleEvent("speechend");
    transitionTo("processing", "native speechend event");
  });

  useSpeechRecognitionEvent("soundstart", () => {
    logLifecycleEvent("soundstart");
  });

  useSpeechRecognitionEvent("soundend", () => {
    logLifecycleEvent("soundend");
  });

  useSpeechRecognitionEvent("volumechange", (event) => {
    logLifecycleEvent("volumechange", { value: event.value });
  });

  useSpeechRecognitionEvent("nomatch", () => {
    logLifecycleEvent("nomatch");
  });

  useSpeechRecognitionEvent("languagedetection", (event) => {
    logLifecycleEvent("languagedetection", {
      detectedLanguage: event.detectedLanguage,
      confidence: event.confidence,
      topLocaleAlternatives: event.topLocaleAlternatives,
    });
  });

  useEffect(() => {
    mountedRef.current = true;
    logVoiceDiagnostic(
      "recognition.hook_mounted",
      { currentState: stateRef.current },
      sessionIdRef.current
    );
    setIsSupported(getNativeRecognitionAvailability());
    void inspectDeviceCapabilities(null);
    void inspectCurrentPermissions(null);

    return () => {
      const hadActiveSession =
        recognitionStartedRef.current || startCallIssuedRef.current;
      clearStartHandshakeTimeout();
      logVoiceDiagnostic(
        "recognition.hook_unmounted",
        {
          hadActiveSession,
          startCallIssued: startCallIssuedRef.current,
          currentState: stateRef.current,
        },
        sessionIdRef.current
      );
      mountedRef.current = false;
      listeningRef.current = false;
      sessionActiveRef.current = false;
      requestedListeningRef.current = false;
      recognitionStartedRef.current = false;
      startCallIssuedRef.current = false;
      startingRef.current = false;
      if (hadActiveSession) {
        try {
          ExpoSpeechRecognitionModule.abort();
          transitionTo("stopped", "hook cleanup aborted active recognition");
        } catch (cleanupError) {
          transitionTo("error", "hook cleanup abort threw");
          logVoiceDiagnosticError(
            "recognition.cleanup_failed",
            cleanupError,
            { currentState: stateRef.current },
            sessionIdRef.current
          );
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
      logVoiceDiagnostic(
        "recognition.start_ignored",
        {
          mounted: mountedRef.current,
          starting: startingRef.current,
          sessionActive: sessionActiveRef.current,
        },
        sessionIdRef.current
      );
      return;
    }

    const sessionId = `voice-${Date.now()}-${++nextSessionNumber}`;
    sessionIdRef.current = sessionId;
    lastLifecycleEventRef.current = null;
    transitionTo("initializing", "user requested recognition");
    logVoiceDiagnostic(
      "recognition.session_created",
      {
        requestedLanguage: ARABIC_RECOGNITION_LOCALE,
        currentState: stateRef.current,
      },
      sessionId
    );

    requestedListeningRef.current = true;
    startingRef.current = true;
    sessionActiveRef.current = true;
    setIsStarting(true);
    setRecognizedText("");
    setPartialText("");
    setError(null);
    hasFinalResultRef.current = false;
    hasErrorRef.current = false;

    void inspectDeviceCapabilities(sessionId);

    try {
      await inspectCurrentPermissions(sessionId);
      transitionTo("requesting_permissions", "requestPermissionsAsync called");
      logVoiceDiagnostic(
        "permission.request_started",
        { api: "requestPermissionsAsync" },
        sessionId
      );
      let permission: Awaited<
        ReturnType<typeof ExpoSpeechRecognitionModule.requestPermissionsAsync>
      >;
      try {
        permission =
          await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      } catch (permissionError) {
        logVoiceDiagnosticError(
          "permission.request_failed",
          permissionError,
          { api: "requestPermissionsAsync" },
          sessionId
        );
        throw permissionError;
      }
      logVoiceDiagnostic(
        "permission.request_result",
        {
          status: permission.status,
          granted: permission.granted,
          canAskAgain: permission.canAskAgain,
          expires: permission.expires,
          restricted: permission.restricted ?? null,
          permissionResponse: permission,
        },
        sessionId
      );
      await inspectCurrentPermissions(sessionId);
      if (!permission.granted) {
        const deniedError = new Error(
          "L’autorisation du microphone est nécessaire."
        );
        transitionTo("error", "required permissions were not granted");
        logVoiceDiagnosticError(
          "permission.denied",
          deniedError,
          {
            status: permission.status,
            canAskAgain: permission.canAskAgain,
            restricted: permission.restricted ?? null,
          },
          sessionId
        );
        throw deniedError;
      }

      if (!mountedRef.current || !requestedListeningRef.current) {
        sessionActiveRef.current = false;
        startingRef.current = false;
        if (mountedRef.current) setIsStarting(false);
        transitionTo("stopped", "start cancelled while permission was pending");
        logVoiceDiagnostic(
          "recognition.start_cancelled",
          { reason: "Screen unmounted or stop requested before native start." },
          sessionId
        );
        return;
      }

      transitionTo("ready", "required permissions granted");
      logVoiceDiagnostic(
        "recognition.configuration",
        {
          requestedLanguage: ARABIC_RECOGNITION_LOCALE,
          partialResults: "enabled via interimResults",
          onDeviceRecognitionRequested: false,
          effectiveOptions: RECOGNITION_OPTIONS,
          configurationNotes: [
            "requiresOnDeviceRecognition is omitted, so the library default is false.",
            "The application does not explicitly select a network or offline service.",
            "The active route (on-device versus network) is controlled by the platform recognition service.",
          ],
        },
        sessionId
      );
      logVoiceDiagnostic(
        "recognition.start_called",
        { currentState: stateRef.current },
        sessionId
      );
      startCallIssuedRef.current = true;
      ExpoSpeechRecognitionModule.start(RECOGNITION_OPTIONS);
      if (!recognitionStartedRef.current) {
        startHandshakeTimeoutRef.current = setTimeout(() => {
          startHandshakeTimeoutRef.current = null;
          if (
            !mountedRef.current ||
            !sessionActiveRef.current ||
            recognitionStartedRef.current
          ) {
            return;
          }

          const timedOutSessionId = sessionId;
          requestedListeningRef.current = false;
          listeningRef.current = false;
          sessionActiveRef.current = false;
          recognitionStartedRef.current = false;
          startCallIssuedRef.current = false;
          startingRef.current = false;
          hasErrorRef.current = true;
          transitionTo("error", "native start event handshake timed out");

          logVoiceDiagnostic(
            "recognition.start_handshake_timeout",
            {
              timeoutMs: START_HANDSHAKE_TIMEOUT_MS,
              lastSuccessfullyReceivedEvent: lastLifecycleEventRef.current,
              currentState: stateRef.current,
            },
            timedOutSessionId
          );

          try {
            ExpoSpeechRecognitionModule.abort();
            logVoiceDiagnostic(
              "recognition.start_handshake_abort_called",
              { reason: "Native start event did not arrive before timeout." },
              timedOutSessionId
            );
          } catch (abortError) {
            logVoiceDiagnosticError(
              "recognition.start_handshake_abort_failed",
              abortError,
              { currentState: stateRef.current },
              timedOutSessionId
            );
          }

          if (mountedRef.current) {
            setIsListening(false);
            setIsStarting(false);
            setError(
              "La reconnaissance vocale n’a pas démarré à temps. Réessaie."
            );
          }
        }, START_HANDSHAKE_TIMEOUT_MS);
        logVoiceDiagnostic(
          "recognition.start_handshake_timeout_scheduled",
          { timeoutMs: START_HANDSHAKE_TIMEOUT_MS },
          sessionId
        );
      }
    } catch (startError) {
      clearStartHandshakeTimeout();
      listeningRef.current = false;
      sessionActiveRef.current = false;
      recognitionStartedRef.current = false;
      startCallIssuedRef.current = false;
      requestedListeningRef.current = false;
      hasErrorRef.current = true;
      transitionTo("error", "recognition start workflow threw");
      logVoiceDiagnosticError(
        "recognition.start_failed",
        startError,
        {
          currentState: stateRef.current,
          lastSuccessfullyReceivedEvent: lastLifecycleEventRef.current,
        },
        sessionId
      );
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
      logVoiceDiagnostic(
        "recognition.start_workflow_completed",
        { currentState: stateRef.current },
        sessionId
      );
    }
  }, []);

  const stopListening = useCallback(async () => {
    requestedListeningRef.current = false;
    logVoiceDiagnostic(
      "recognition.stop_requested",
      {
        starting: startingRef.current,
        recognitionStarted: recognitionStartedRef.current,
        listening: listeningRef.current,
      },
      sessionIdRef.current
    );

    if (startingRef.current && !recognitionStartedRef.current) {
      if (startCallIssuedRef.current) {
        clearStartHandshakeTimeout();
        try {
          ExpoSpeechRecognitionModule.abort();
          logVoiceDiagnostic(
            "recognition.pending_start_aborted",
            { reason: "Stop requested before native start event." },
            sessionIdRef.current
          );
        } catch (abortError) {
          logVoiceDiagnosticError(
            "recognition.pending_start_abort_failed",
            abortError,
            { currentState: stateRef.current },
            sessionIdRef.current
          );
        }
        sessionActiveRef.current = false;
        listeningRef.current = false;
        recognitionStartedRef.current = false;
        startCallIssuedRef.current = false;
        startingRef.current = false;
        hasErrorRef.current = true;
        transitionTo("stopped", "stop requested before native start event");
        if (mountedRef.current) {
          setIsListening(false);
          setIsStarting(false);
        }
      } else {
        sessionActiveRef.current = false;
        transitionTo("stopped", "stop requested while permissions pending");
      }
      return;
    }

    if (
      !recognitionStartedRef.current &&
      !listeningRef.current &&
      !sessionActiveRef.current
    ) {
      logVoiceDiagnostic(
        "recognition.stop_ignored",
        { reason: "No active recognition session." },
        sessionIdRef.current
      );
      return;
    }

    if (sessionActiveRef.current && !recognitionStartedRef.current) {
      clearStartHandshakeTimeout();
      try {
        ExpoSpeechRecognitionModule.abort();
        logVoiceDiagnostic(
          "recognition.pending_start_aborted",
          { reason: "Stop requested while native start was pending." },
          sessionIdRef.current
        );
      } catch (abortError) {
        logVoiceDiagnosticError(
          "recognition.pending_start_abort_failed",
          abortError,
          { currentState: stateRef.current },
          sessionIdRef.current
        );
      }
      sessionActiveRef.current = false;
      listeningRef.current = false;
      recognitionStartedRef.current = false;
      startCallIssuedRef.current = false;
      hasErrorRef.current = true;
      transitionTo("stopped", "pending native start aborted by user");
      if (mountedRef.current) {
        setIsListening(false);
        setIsStarting(false);
      }
      return;
    }

    transitionTo("stopping", "user requested recognition stop");
    try {
      ExpoSpeechRecognitionModule.stop();
      logVoiceDiagnostic(
        "recognition.stop_called",
        { currentState: stateRef.current },
        sessionIdRef.current
      );
    } catch (stopError) {
      transitionTo("error", "native stop call threw");
      logVoiceDiagnosticError(
        "recognition.stop_failed",
        stopError,
        {
          currentState: stateRef.current,
          lastSuccessfullyReceivedEvent: lastLifecycleEventRef.current,
        },
        sessionIdRef.current
      );
      const message =
        stopError instanceof Error ? stopError.message : String(stopError);
      if (mountedRef.current) {
        setError(`Impossible d’arrêter la reconnaissance vocale : ${message}`);
      }
    }
  }, []);

  const resetRecognition = useCallback(() => {
    logVoiceDiagnostic(
      "recognition.ui_state_reset",
      { currentState: stateRef.current },
      sessionIdRef.current
    );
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
    isSupported,
    recognizedText,
    partialText,
    resetRecognition,
    startListening,
    stopListening,
  };
}

async function inspectDeviceCapabilities(sessionId: string | null): Promise<void> {
  if (!areVoiceDiagnosticsEnabled()) return;

  let recognitionAvailable: boolean | null = null;
  let onDeviceRecognitionSupported: boolean | null = null;

  try {
    recognitionAvailable =
      ExpoSpeechRecognitionModule.isRecognitionAvailable();
    logVoiceDiagnostic(
      "capability.recognition_availability",
      { available: recognitionAvailable },
      sessionId
    );
  } catch (error) {
    logVoiceDiagnosticError(
      "capability.recognition_availability_failed",
      error,
      { capability: "isRecognitionAvailable" },
      sessionId
    );
  }

  try {
    onDeviceRecognitionSupported =
      ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
    logVoiceDiagnostic(
      "capability.on_device_recognition",
      { supported: onDeviceRecognitionSupported },
      sessionId
    );
  } catch (error) {
    logVoiceDiagnosticError(
      "capability.on_device_recognition_check_failed",
      error,
      { capability: "supportsOnDeviceRecognition" },
      sessionId
    );
  }

  if (Platform.OS === "android") {
    try {
      const services =
        ExpoSpeechRecognitionModule.getSpeechRecognitionServices();
      const defaultService =
        ExpoSpeechRecognitionModule.getDefaultRecognitionService();
      logVoiceDiagnostic(
        "capability.android_recognition_services",
        {
          availableServices: services,
          defaultService: defaultService.packageName || null,
          serviceInstalled: services.length > 0,
        },
        sessionId
      );
    } catch (error) {
      logVoiceDiagnosticError(
        "capability.android_recognition_services_failed",
        error,
        { limitation: "The service list could not be queried on this runtime." },
        sessionId
      );
    }
  }

  try {
    const supportedLanguages =
      await ExpoSpeechRecognitionModule.getSupportedLocales({});
    const requestedLanguage = ARABIC_RECOGNITION_LOCALE.toLowerCase();
    const hasSupportedLocaleList = supportedLanguages.locales.length > 0;
    const supportsRequestedLanguage = hasSupportedLocaleList
      ? supportedLanguages.locales.some(
          (locale) => locale.toLowerCase() === requestedLanguage
        )
      : null;
    const requestedLanguageInstalled =
      Platform.OS === "android" && supportedLanguages.installedLocales.length > 0
        ? supportedLanguages.installedLocales.some(
            (locale) => locale.toLowerCase() === requestedLanguage
          )
        : null;

    logVoiceDiagnostic(
      "capability.supported_languages",
      {
        requestedLanguage: ARABIC_RECOGNITION_LOCALE,
        supportsRequestedLanguage,
        requestedLanguageInstalled,
        locales: supportedLanguages.locales,
        installedLocales: supportedLanguages.installedLocales,
        localeListSemantics:
          Platform.OS === "ios"
            ? "iOS reports the supported locale list as installedLocales too; this does not prove that the requested model is available for offline use."
            : "Android values are returned by the selected recognition service; an empty list may mean the API level or service did not expose locale support.",
        recognitionAvailable,
        onDeviceRecognitionSupported,
        networkRequirement:
          "Network use is not forced or ruled out by the effective options.",
      },
      sessionId
    );
  } catch (error) {
    logVoiceDiagnosticError(
      "capability.supported_languages_check_failed",
      error,
      {
        requestedLanguage: ARABIC_RECOGNITION_LOCALE,
        limitation:
          Platform.OS === "android" && Number(Platform.Version) <= 31
            ? "The library does not expose supported locales on Android 12 and below."
            : "The platform or recognition service did not provide the locale list.",
      },
      sessionId
    );
  }
}

async function inspectCurrentPermissions(
  sessionId: string | null
): Promise<void> {
  if (!areVoiceDiagnosticsEnabled()) return;

  const checks = [
    {
      permission: "microphone",
      read: () => ExpoSpeechRecognitionModule.getMicrophonePermissionsAsync(),
    },
    {
      permission: "speech_recognition",
      read: () =>
        ExpoSpeechRecognitionModule.getSpeechRecognizerPermissionsAsync(),
    },
  ] as const;

  await Promise.all(
    checks.map(async ({ permission, read }) => {
      try {
        const result = await read();
        logVoiceDiagnostic(
          "permission.current_status",
          {
            permission,
            status: result.status,
            granted: result.granted,
            canAskAgain: result.canAskAgain,
            expires: result.expires,
            restricted: "restricted" in result ? result.restricted : null,
            response: result,
          },
          sessionId
        );
      } catch (error) {
        logVoiceDiagnosticError(
          "permission.status_check_failed",
          error,
          { permission },
          sessionId
        );
      }
    })
  );
}
