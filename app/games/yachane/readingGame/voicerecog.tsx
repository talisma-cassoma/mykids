import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useSpeechRecognition } from "@/utils/useSpeechRecognition";

export default function ArabicVoiceRecognitionScreen() {
  const {
    error,
    isListening,
    isStarting,
    isSupported,
    recognizedText,
    partialText,
    startListening,
    stopListening,
  } = useSpeechRecognition();

  const isBusy = isStarting;
  const isActive = isListening;
  const displayedText = recognizedText || partialText;

  const toggleRecognition = () => {
    if (isActive) {
      void stopListening();
      return;
    }

    void startListening();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => router.replace("/games/yachane/StartScreen")}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>Voltar</Text>
        </Pressable>

        <Text style={styles.title}>Reconhecimento de fala em árabe</Text>
        <Text style={styles.status} accessibilityLiveRegion="polite">
          {isStarting
            ? "Iniciando reconhecimento..."
            : isListening
              ? "Ouvindo você"
              : "Parado"}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isBusy || !isSupported }}
          disabled={isBusy || !isSupported}
          onPress={toggleRecognition}
          style={[
            styles.toggleButton,
            isActive ? styles.stopButton : styles.startButton,
            (isBusy || !isSupported) && styles.disabledButton,
          ]}
        >
          {isBusy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.toggleButtonText}>
              {isActive ? "Parar reconhecimento" : "Iniciar reconhecimento"}
            </Text>
          )}
        </Pressable>

        <View
          accessibilityLiveRegion="polite"
          style={styles.transcriptContainer}
        >
          <Text style={styles.transcriptLabel}>Texto reconhecido</Text>
          <Text style={styles.transcript} selectable>
            {displayedText || "A fala aparecerá aqui"}
          </Text>
        </View>

        {!isSupported && (
          <Text style={styles.error}>
            O reconhecimento de fala não está disponível nesta plataforma.
          </Text>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8F7FC",
  },
  container: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  backButtonText: {
    color: "#51418C",
    fontSize: 16,
    fontWeight: "600",
  },
  title: {
    marginTop: 48,
    color: "#252238",
    fontSize: 25,
    fontWeight: "700",
    textAlign: "center",
  },
  status: {
    marginTop: 20,
    color: "#625F70",
    fontSize: 17,
    textAlign: "center",
  },
  toggleButton: {
    minWidth: 220,
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    paddingHorizontal: 24,
    borderRadius: 18,
  },
  startButton: {
    backgroundColor: "#6849D8",
  },
  stopButton: {
    backgroundColor: "#C34452",
  },
  disabledButton: {
    opacity: 0.6,
  },
  toggleButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  transcriptContainer: {
    width: "100%",
    minHeight: 170,
    marginTop: 38,
    padding: 20,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
  },
  transcriptLabel: {
    color: "#625F70",
    fontSize: 15,
    textAlign: "left",
  },
  transcript: {
    marginTop: 18,
    color: "#252238",
    fontSize: 23,
    lineHeight: 38,
    textAlign: "right",
    writingDirection: "rtl",
  },
  error: {
    width: "100%",
    marginTop: 18,
    color: "#B42332",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
});