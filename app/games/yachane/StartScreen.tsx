import React, { useState } from "react";
import { TouchableOpacity, View, StyleSheet, ScrollView } from "react-native";
import { router } from "expo-router";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { GameHeader } from "@/components/Header";
import LinearGradient from "react-native-linear-gradient";
import { useYachane } from "@/context/YachaneContext";
import { Pillar } from "@/components/Pillar";
import {
    IconBrandYoutubeKids, IconEdit, IconArrowLeft,
    IconBrush, IconBook, IconPlusEqual, IconTrophy
} from "@tabler/icons-react-native";
import { Colors } from "@/constants/Colors";

export default function StartScreen() {
    const { mode } = useYachane();
    const [activePillar, setActivePillar] = useState<number | null>(null);

    const isDark = mode === "dark";
    const iconColor = isDark ? "#FFFFFF" : "#333333";

    const gradientColors = isDark
        ? [Colors.dark.background, "#333333", "#34C759"]
        : [Colors.light.background, Colors.light.background, "#34C759"];

    const shadowColor = isDark ? Colors.dark.background : Colors.light.background;

    const isPillarActive = (index: number) => activePillar === index;

    return (
        <ThemedSafeAreaView
            style={styles.safeArea} >
            <View style={styles.headerContainer}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.replace("/games/yachane/home")}
                >
                    <IconArrowLeft color={Colors[mode].icon} style={styles.backIcon} />
                </TouchableOpacity>
                <GameHeader
                    trophiesCount={0}
                    //coinsCount={45}
                    settingsRoute="/games/yachane/settings/SettingsScreen"
                    scoringRoute="/games/yachane/EndScreen"
                    currentProfile={{
                        name: "Dino",
                        avatarSvgName: "DinoProfileAvatarSvg",
                        startScreenRoute: "/games/yachane/StartScreen",
                    }}
                    otherProfile={{
                        name: "Ayla",
                        avatarSvgName: "PrincessProfileAvatarSvg",
                        startScreenRoute: "/games/ayla/StartScreen",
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
                    {/* Usamos ScrollView para permitir rolar a trilha caso ela cresça */}
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={[styles.innerShadowOverlay, { shadowColor }]}>

                            {/* Trilha Isométrica em zigue-zague usando offsets horizontais */}
                            <View style={[styles.pillarWrapper, { transform: [{ translateX: 40 }], zIndex: isPillarActive(0) ? 10 : 1 }]}>
                                <Pillar
                                    message="apprendre animation"
                                    link="/games/yachane/animationVideo"
                                    pillar="PillarCubeSmSvg"
                                    status={isPillarActive(0) ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(0)}
                                >
                                    <Pillar.Collectible style={styles.collectibleRow}>
                                        <IconBrush size={20} color={iconColor} />
                                        <IconBrandYoutubeKids size={20} color={iconColor} />
                                    </Pillar.Collectible>
                                </Pillar>
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: -30 }], zIndex: isPillarActive(1) ? 10 : 1 }]}>
                                <Pillar
                                    message="multiplication"
                                    link="/games/yachane/game7"
                                    pillar="PillarCylinderSmSvg"
                                    status={isPillarActive(1) ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(1)}
                                >
                                    <Pillar.Collectible style={{ flexDirection: "row" }}>
                                        <IconTrophy size={20} color={iconColor} />
                                        <IconPlusEqual size={20} color={iconColor} />
                                    </Pillar.Collectible>
                                </Pillar>
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: 20 }], zIndex: isPillarActive(2) ? 10 : 1 }]}>
                                <Pillar
                                    message="Lisons un texte"
                                    link="/games/yachane/readingGame/voicerecog"
                                    pillar="PillarCylinderSmSvg"
                                    status={isPillarActive(2) ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(2)}
                                >
                                    <Pillar.Collectible style={{ flexDirection: "row" }}>

                                        <IconBook size={20} color={iconColor} />
                                        <IconEdit size={20} color={iconColor} />
                                    </Pillar.Collectible>
                                </Pillar>
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: -40 }], zIndex: isPillarActive(3) ? 10 : 1 }]}>
                                <Pillar
                                    message="C'est l'heure du test!"
                                    link="/games/yachane/game1"
                                    pillar="PillarCubeLgSvg"
                                    collectibles='TestSvg'
                                    status={isPillarActive(3) ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(3)}
                                />
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: 10 }], zIndex: isPillarActive(4) ? 10 : 1 }]}>
                                <Pillar
                                    message="verifions les points"
                                    //link="/games/ayla/EndScreen"
                                    pillar="PillarCylinderLgSvg"
                                    collectibles='TrophySvg'
                                    status={isPillarActive(4) ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(4)}
                                />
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
        width: '100%',
        minHeight: 400,
        overflow: 'hidden',
    },
    gradientContainer: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    scrollContent: {
        paddingVertical: 30,
        alignItems: "center",
    },
    innerShadowOverlay: {
        width: '100%',
        alignItems: 'center',
        flexDirection: "column-reverse",
        paddingTop: 150,
        gap: 10,
        shadowOffset: { width: 0, height: 416 },
        shadowOpacity: 1,
        shadowRadius: 497.25 / 2,
        elevation: 25,
    },
    button: {
        backgroundColor: "#4caf50",
        padding: 10,
        justifyContent: "center",
        alignItems: "center",
        width: 100,
        borderRadius: 8,
    },
    collectibleRow: {
        flexDirection: "row",
    },
    pillarWrapper: {
        paddingVertical: 16,
    }
});