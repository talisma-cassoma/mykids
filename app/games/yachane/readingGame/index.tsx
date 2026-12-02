import React, { useState } from 'react';
import { TouchableOpacity, Text, View, StyleSheet, ScrollView } from "react-native";
import { Color, router } from "expo-router";
import { ThemedSafeAreaView } from "@/components/ThemedSafeAreaView";
import { GameHeader } from "@/components/Header";
import LinearGradient from 'react-native-linear-gradient';
import { useGame, useYachane } from "@/context/YachaneContext";
import { Pillar } from "@/components/Pillar"
import { ThemedText } from '@/components/ThemedText';
import {
    IconSearch, IconBlocks, IconBrandYoutubeKids, IconEdit,
    IconHandMove, IconArrowLeft, IconBrush, IconBook, IconPlusEqual
} from "@tabler/icons-react-native"
import { Colors } from "@/constants/Colors";

export default function ReadingGame() {
    const { selectedGames, mode } = useYachane();
    const [activePillar, setActivePillar] = useState<number | null>(null);

    const gradientColors = mode === "dark"
        ? [Colors.dark.background, "#333", '#34C759']
        : [Colors.light.background, Colors.light.background, '#34C759'];

    const shadowColor = mode === "dark" ? Colors.dark.background : Colors.light.background;

    return (
        <ThemedSafeAreaView
            style={styles.safeArea} >
            <View style={{ width: "100%", paddingHorizontal: 28, }}>
                <TouchableOpacity style={{ width: 40, height: 40, backgroundColor: "transparent" }}
                    onPress={() => router.replace("/games/yachane/StartScreen")}>
                    <IconArrowLeft color={Colors[mode].icon} style={{ alignSelf: "flex-start" }} />
                </TouchableOpacity>
                <GameHeader
                    trophiesCount={12}
                    coinsCount={45}
                    settingsRoute="/games/yachane/settings/SettingsScreen"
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
                            <View style={[styles.pillarWrapper, { transform: [{ translateX: 40 }], zIndex: activePillar === 0 ? 10 : 1 }]}>
                                <Pillar
                                    message="apprendre animation"
                                    link="/games/yachane/readingGame/introduction"
                                    pillar="PillarCubeSmSvg"
                                    status={activePillar === 0 ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(0)}
                                >
                                    <Pillar.Collectible style={{ flexDirection: "row", gap: -1 }}>
                                        <IconBrush size={20} color={mode === "dark" ? "#FFFFFF" : "#333"} />
                                        <IconBrandYoutubeKids size={20} color={mode === "dark" ? "#FFFFFF" : "#333"} />
                                    </Pillar.Collectible>
                                </Pillar>
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: -30 }], zIndex: activePillar === 1 ? 10 : 1 }]}>
                                <Pillar
                                    message="multiplication"
                                    link="/games/yachane/game2"
                                    pillar="PillarCylinderSmSvg"
                                    status={activePillar === 1 ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(1)}
                                >
                                    <Pillar.Collectible style={{ flexDirection: "row" }}>
                                        <ThemedText darkColor="#FFFFFF" >2x4</ThemedText>
                                        <IconPlusEqual size={20} color={mode === "dark" ? "#FFFFFF" : "#333"} />
                                    </Pillar.Collectible>
                                </Pillar>
                            </View>

                            <View style={[{ transform: [{ translateX: 20 }], zIndex: activePillar === 2 ? 10 : 1 }]}>
                                <Pillar
                                    message="Ecrivons les chiffres"
                                    link="/games/yachane/game4"
                                    pillar="PillarCylinderSmSvg"
                                    status={activePillar === 3 ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(3)}
                                >
                                    <Pillar.Collectible style={{ flexDirection: "row" }}>

                                        <IconBook size={20} color={mode === "dark" ? "#FFFFFF" : "#333"} />
                                        <IconEdit size={20} color={mode === "dark" ? "#FFFFFF" : "#333"} />
                                    </Pillar.Collectible>
                                </Pillar>
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: -40 }], zIndex: activePillar === 3 ? 10 : 1 }]}>
                                <Pillar
                                    message="C'est l'heure du test!"
                                    link="/games/yachane/game5"
                                    pillar="PillarCubeLgSvg"
                                    collectibles='TestSvg'
                                    status={activePillar === 4 ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(4)}
                                />
                            </View>

                            <View style={[styles.pillarWrapper, { transform: [{ translateX: 10 }], zIndex: activePillar === 4 ? 10 : 1 }]}>
                                 <Pillar
                                    message="verifions les points"
                                    link="/games/ayla/EndScreen"
                                    pillar="PillarCylinderLgSvg"
                                    collectibles='TrophySvg'
                                    status={activePillar === 5 ? "clicked" : "idle"}
                                    onPress={() => setActivePillar(5)}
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
    pillarWrapper: {
        paddingVertical: 16,
    }
});