import { onTranslateTask } from "expo-translate-text";

export async function translate(arabicText: string): Promise<string> {
  const text = arabicText.trim();
  if (!text) {
    throw new Error("Arabic text is required for translation.");
  }

  const result = await onTranslateTask({
    input: text,
    sourceLangCode: "ar",
    targetLangCode: "fr",
    preferredStrategy: "highFidelity",
    requiresWifi: false,
    requireCharging: false,
  });

  if (typeof result.translatedTexts !== "string" || !result.translatedTexts.trim()) {
    throw new Error("The translation service returned an invalid French translation.");
  }

  return result.translatedTexts.trim();
}
