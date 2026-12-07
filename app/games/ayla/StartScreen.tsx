import React, { useState } from "react";
import { TouchableOpacity, View, StyleSheet, ScrollView } from "react-native";
import { useAyla } from "@/context/AylaContext";
import { router } from "expo-router";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { GameHeader } from "@/components/Header";
import LinearGradient from "react-native-linear-gradient";
import { Pillar } from "@/components/Pillar";
import { ThemedText } from "@/components/ThemedText";
import {
  IconSearch,
  IconBlocks,
  IconBrandYoutubeKids,
  IconEdit,
  IconHandMove,
  IconArrowLeft,
} from "@tabler/icons-react-native";
import { Colors } from "@/constants/Colors";

interface ActivePillar {
  moduleId: "m1" | "m2";
  index: number;
}

export default function StartScreen() {
  const { mode } = useAyla();
  const [activePillar, setActivePillar] = useState<ActivePillar | null>(null);

  const isDark = mode === "dark";
  const iconColor = isDark ? "#FFFFFF" : "#333333";

  const gradientColors = isDark
    ? [Colors.dark.background, "#333333", "#34C759"]
    : [Colors.light.background, Colors.light.background, "#34C759"];

  const shadowColor = isDark ? Colors.dark.background : Colors.light.background;

  const isPillarActive = (moduleId: "m1" | "m2", index: number) =>
    activePillar?.moduleId === moduleId && activePillar?.index === index;

  return (
    <ThemedSafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace("/select-profile")}
        >
          <IconArrowLeft color={Colors[mode].icon} style={styles.backIcon} />
        </TouchableOpacity>
        <GameHeader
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
          validate={{ isActive: false }}
        />
      </View>

      <View style={styles.wrapper}>
        <LinearGradient
          key={mode}
          colors={gradientColors}
          locations={[0, 0.5, 1]}
          style={styles.gradientContainer}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.innerShadowOverlay, { shadowColor }]}>
              {/* Module 1: Les Chiffres */}
              <View style={styles.moduleSection}>
                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: 40 }], zIndex: isPillarActive("m1", 0) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Apprendre à compter avec les titounis"
                    link="/games/ayla/numbers/game1"
                    pillar="PillarCubeSmSvg"
                    status={isPillarActive("m1", 0) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m1", index: 0 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <ThemedText darkColor="#FFFFFF">123</ThemedText>
                      <IconBrandYoutubeKids size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: -30 }], zIndex: isPillarActive("m1", 1) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Trouvez le chiffre"
                    link="/games/ayla/numbers/game2"
                    pillar="PillarCylinderSmSvg"
                    status={isPillarActive("m1", 1) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m1", index: 1 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <ThemedText darkColor="#FFFFFF">123</ThemedText>
                      <IconSearch size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: 20 }], zIndex: isPillarActive("m1", 2) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Organisez les chiffres"
                    link="/games/ayla/numbers/game3"
                    pillar="PillarCylinderSmSvg"
                    status={isPillarActive("m1", 2) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m1", index: 2 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <IconBlocks size={20} color={iconColor} />
                      <IconHandMove size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: -40 }], zIndex: isPillarActive("m1", 3) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Écrivons les chiffres"
                    link="/games/ayla/numbers/game4"
                    pillar="PillarCylinderSmSvg"
                    status={isPillarActive("m1", 3) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m1", index: 3 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <ThemedText darkColor="#FFFFFF">123</ThemedText>
                      <IconEdit size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: 10 }], zIndex: isPillarActive("m1", 4) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="C'est l'heure du test !"
                    link="/games/ayla/numbers/game5"
                    pillar="PillarCubeLgSvg"
                    collectibles="TestSvg"
                    status={isPillarActive("m1", 4) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m1", index: 4 })}
                  />
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: -20 }], zIndex: isPillarActive("m1", 5) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Que le jeu commence!"
                    //link="/games/ayla/EndScreen"
                    link="/games/ayla/statistics"
                    pillar="PillarCylinderLgSvg"
                    collectibles="TrophySvg"
                    status={isPillarActive("m1", 5) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m1", index: 5 })}
                  />
                </View>

                <View style={styles.moduleSectionButton}>
                  <TouchableOpacity activeOpacity={0.85} style={styles.moduleBadgeButton}>
                    <ThemedText style={styles.moduleBadgeText}>
                      Module 1: LES CHIFFRES
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Module 2: L'Alphabet */}
              <View style={styles.moduleSection}>
                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: 40 }], zIndex: isPillarActive("m2", 0) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="La chanson de l'alphabet avec les titounis"
                    link="/games/ayla/alphabetic/game1"
                    pillar="PillarCubeSmSvg"
                    status={isPillarActive("m2", 0) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m2", index: 0 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <ThemedText darkColor="#FFFFFF">ABC</ThemedText>
                      <IconBrandYoutubeKids size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: -30 }], zIndex: isPillarActive("m2", 1) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Trouvez les lettres"
                    link="/games/ayla/alphabetic/game2"
                    pillar="PillarCylinderSmSvg"
                    status={isPillarActive("m2", 1) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m2", index: 1 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <ThemedText darkColor="#FFFFFF">ABC</ThemedText>
                      <IconSearch size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: 20 }], zIndex: isPillarActive("m2", 2) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Organisez les lettres"
                    link="/games/ayla/alphabetic/game3"
                    pillar="PillarCylinderSmSvg"
                    status={isPillarActive("m2", 2) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m2", index: 2 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <IconBlocks size={20} color={iconColor} />
                      <IconHandMove size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: -40 }], zIndex: isPillarActive("m2", 3) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Écrivons les lettres"
                    link="/games/ayla/alphabetic/game4"
                    pillar="PillarCylinderSmSvg"
                    status={isPillarActive("m2", 3) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m2", index: 3 })}
                  >
                    <Pillar.Collectible style={styles.collectibleRow}>
                      <ThemedText darkColor="#FFFFFF">ABC</ThemedText>
                      <IconEdit size={20} color={iconColor} />
                    </Pillar.Collectible>
                  </Pillar>
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: 10 }], zIndex: isPillarActive("m2", 4) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="C'est l'heure du test !"
                    link="/games/ayla/alphabetic/game5"
                    pillar="PillarCubeLgSvg"
                    collectibles="TestSvg"
                    status={isPillarActive("m2", 4) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m2", index: 4 })}
                  />
                </View>

                <View
                  style={[
                    styles.pillarWrapper,
                    { transform: [{ translateX: -20 }], zIndex: isPillarActive("m2", 5) ? 10 : 1 },
                  ]}
                >
                  <Pillar
                    message="Que le jeu commence!"
                    //link="/games/ayla/EndScreen"
                    pillar="PillarCylinderLgSvg"
                    collectibles="TrophySvg"
                    status={isPillarActive("m2", 5) ? "clicked" : "idle"}
                    onPress={() => setActivePillar({ moduleId: "m2", index: 5 })}
                  />
                </View>

                <View style={styles.moduleSectionButton}>
                  <TouchableOpacity activeOpacity={0.85} style={styles.moduleBadgeButton}>
                    <ThemedText style={styles.moduleBadgeText}>
                      Module 2: L'ALPHABET
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </LinearGradient>
      </View>
    </ThemedSafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    padding: 0,
    paddingTop: 80,
    flexDirection: "column",
    alignItems: "center",
    gap: 20,
  },
  headerContainer: {
    width: "100%",
    paddingHorizontal: 28,
  },
  backButton: {
    width: 40,
    height: 40,
    backgroundColor: "transparent",
  },
  backIcon: {
    alignSelf: "flex-start",
  },
  wrapper: {
    flex: 1,
    width: "100%",
    minHeight: 400,
    overflow: "hidden",
  },
  gradientContainer: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  scrollContent: {
    paddingVertical: 30,
    alignItems: "center",
  },
  innerShadowOverlay: {
    width: "100%",
    alignItems: "center",
    flexDirection: "column-reverse",
    gap: 10,
    shadowOffset: { width: 0, height: 416 },
    shadowOpacity: 1,
    shadowRadius: 248.625,
    elevation: 25,
  },
  moduleSection: {
    width: "100%",
    alignItems: "center",
    flexDirection: "column-reverse",
    gap: 10,
  },
  moduleSectionButton: {
    marginBottom: 80,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  moduleBadgeButton: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4CAF50",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 25,
    gap: 8,
  },
  moduleBadgeText: {
    fontFamily: "Obviously-Demo",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    opacity: 0.85,
    color: "#FFFFFF",
  },
  collectibleRow: {
    flexDirection: "row",
  },
  pillarWrapper: {
    paddingVertical: 16,
  },
});