import Constants from "expo-constants";
import { Platform } from "react-native";

type DiagnosticSettings = {
  enabled?: boolean;
  logTranscripts?: boolean;
};

type DiagnosticError = {
  errorName: string;
  errorMessage: string;
  errorCode?: string | number;
  errorDetails?: unknown;
  stack?: string;
};

const isExplicitlyEnabled =
  typeof process !== "undefined" &&
  process.env.EXPO_PUBLIC_VOICE_DIAGNOSTICS === "true";
const isExplicitlyDisabled =
  typeof process !== "undefined" &&
  process.env.EXPO_PUBLIC_VOICE_DIAGNOSTICS === "false";
const transcriptsExplicitlyEnabled =
  typeof process !== "undefined" &&
  process.env.EXPO_PUBLIC_VOICE_DIAGNOSTICS_TRANSCRIPTS === "true";

let diagnosticsEnabled =
  !isExplicitlyDisabled && (__DEV__ || isExplicitlyEnabled);
let transcriptLoggingEnabled = transcriptsExplicitlyEnabled && diagnosticsEnabled;

export function configureVoiceDiagnostics(settings: DiagnosticSettings): void {
  if (typeof settings.enabled === "boolean") {
    diagnosticsEnabled = settings.enabled;
  }
  if (typeof settings.logTranscripts === "boolean") {
    transcriptLoggingEnabled = settings.logTranscripts && diagnosticsEnabled;
  }
}

export function areVoiceDiagnosticsEnabled(): boolean {
  return diagnosticsEnabled;
}

export function areVoiceTranscriptDiagnosticsEnabled(): boolean {
  return diagnosticsEnabled && transcriptLoggingEnabled;
}

export function getVoiceAppContext() {
  return {
    platform: Platform.OS,
    osVersion: Platform.Version,
    appVersion: Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? null,
    buildVersion: Constants.nativeBuildVersion ?? null,
    executionEnvironment: Constants.executionEnvironment,
  };
}

export function toVoiceDiagnosticError(error: unknown): DiagnosticError {
  if (error instanceof Error) {
    return {
      errorName: error.name,
      errorMessage: error.message,
      errorCode: getErrorCode(error),
      errorDetails: getErrorDetails(error),
      stack: error.stack,
    };
  }

  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    return {
      errorName: typeof record.name === "string" ? record.name : "UnknownError",
      errorMessage:
        typeof record.message === "string"
          ? record.message
          : "A non-Error value was thrown.",
      errorCode:
        typeof record.code === "string" || typeof record.code === "number"
          ? record.code
          : undefined,
      errorDetails: toJsonSafe(record),
      stack: typeof record.stack === "string" ? record.stack : undefined,
    };
  }

  return {
    errorName: "UnknownError",
    errorMessage: String(error),
  };
}

export function logVoiceDiagnostic(
  event: string,
  details: Record<string, unknown> = {},
  sessionId?: string | null
): void {
  if (!diagnosticsEnabled) return;

  const record = {
    timestamp: new Date().toISOString(),
    event,
    sessionId: sessionId ?? null,
    ...details,
  };

  try {
    console.info(`[VOICE_DIAGNOSTICS] ${JSON.stringify(toJsonSafe(record))}`);
  } catch (error) {
    console.error(
      `[VOICE_DIAGNOSTICS] ${JSON.stringify({
        timestamp: new Date().toISOString(),
        event: "diagnostic.serialization_error",
        sessionId: sessionId ?? null,
        sourceEvent: event,
        errorMessage: error instanceof Error ? error.message : String(error),
      })}`
    );
  }
}

export function logVoiceDiagnosticError(
  event: string,
  error: unknown,
  details: Record<string, unknown> = {},
  sessionId?: string | null
): void {
  logVoiceDiagnostic(
    event,
    {
      ...details,
      ...toVoiceDiagnosticError(error),
    },
    sessionId
  );
}

function getErrorCode(error: Error): string | number | undefined {
  const code = (error as Error & { code?: unknown }).code;
  return typeof code === "string" || typeof code === "number" ? code : undefined;
}

function getErrorDetails(error: Error): unknown {
  const details = (error as Error & { details?: unknown }).details;
  return toJsonSafe(details);
}

function toJsonSafe(
  value: unknown,
  ancestors: WeakSet<object> = new WeakSet()
): unknown {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "undefined") return undefined;
  if (typeof value === "bigint") return value.toString();
  if (typeof value !== "object") return String(value);
  if (ancestors.has(value)) return "[Circular]";

  ancestors.add(value);
  const safeValue = Array.isArray(value)
    ? value.map((item) => toJsonSafe(item, ancestors))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          toJsonSafe(item, ancestors),
        ])
      );
  ancestors.delete(value);
  return safeValue;
}
