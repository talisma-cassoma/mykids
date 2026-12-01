import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  useWindowDimensions,
  StyleSheet,
  ScrollView,
  LayoutChangeEvent,
  Animated as RNAnimated,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import Svg, { Defs, Pattern, Circle, Rect } from 'react-native-svg';
import { router } from 'expo-router';
import { ThemedSafeAreaView } from '@/components/ThemedSafeAreaView';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import {
  IconPlayerPlay,
  IconBook,
  IconSettings,
  IconPencil,
  IconPointer,
  IconQuestionMark,
  IconMessageCircle,
  IconCode,
  IconSparkles,
  IconWaveSine,
} from '@tabler/icons-react-native';
import { SvgAsset } from '@/components/SvgAssets';
import { useYachane } from '@/context/YachaneContext';

// ============================================================================
// 1. COMPONENTE DE EFEITO TYPING (Bien Venue <-> مرحبا)
// ============================================================================
const WORDS = ['Bien Venue', 'مرحبا'];

function TypingTitle({ isPortrait }: { isPortrait: boolean }) {
  const [wordIndex, setWordIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const cursorOpacity = useSharedValue(1);

  // Piscar suave do cursor
  useEffect(() => {
    cursorOpacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 450 }),
        withTiming(1, { duration: 450 })
      ),
      -1,
      true
    );
  }, []);

  // Lógica de digitação e apagamento
  useEffect(() => {
    const currentWord = WORDS[wordIndex];
    const typingSpeed = isDeleting ? 65 : 115;

    const timeout = setTimeout(() => {
      if (!isDeleting) {
        if (displayedText.length < currentWord.length) {
          setDisplayedText(currentWord.slice(0, displayedText.length + 1));
        } else {
          // Pausa antes de começar a apagar
          setTimeout(() => setIsDeleting(true), 1800);
        }
      } else {
        if (displayedText.length > 0) {
          setDisplayedText(currentWord.slice(0, displayedText.length - 1));
        } else {
          setIsDeleting(false);
          setWordIndex((prev) => (prev + 1) % WORDS.length);
        }
      }
    }, typingSpeed);

    return () => clearTimeout(timeout);
  }, [displayedText, isDeleting, wordIndex]);

  const animatedCursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
  }));

  return (
    <View style={styles.typingContainer}>
      <ThemedText
        style={{
          fontFamily: 'Obviously-Demo-Bold',
          fontSize: isPortrait ? 34 : 42,
          lineHeight: isPortrait ? 46 : 56,
          textAlign: 'center',
        }}
      >
        {displayedText}
      </ThemedText>
      <Animated.View style={[styles.cursor, animatedCursorStyle]} />
    </View>
  );
}

// ============================================================================
// 2. ÍCONE FLUTUANTE COM REANIMATED
// ============================================================================
interface FloatingIconProps {
  Icon: typeof IconPencil;
  top: `${number}%`;
  left: `${number}%`;
  color: string;
  size?: number;
  rotate?: number;
  delay?: number;
}

function FloatingIcon({
  Icon,
  top,
  left,
  color,
  size = 22,
  rotate = 0,
  delay = 0,
}: FloatingIconProps) {
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(rotate);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-9, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
          withTiming(9, { duration: 2400, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    rotation.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(rotate + 6, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
          withTiming(rotate - 6, { duration: 3000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top,
          left,
          opacity: 0.45,
        },
        animatedStyle,
      ]}
    >
      <Icon size={size} color={color} strokeWidth={1.8} />
    </Animated.View>
  );
}

// ============================================================================
// 3. FUNDO DOTTED GRID + ÍCONES FLUTUANTES
// ============================================================================
function DottedGridBackground() {
  return (
    <ThemedView style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Grid Pontilhado em SVG */}
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="dottedGrid"
            width="22"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <Circle cx="2" cy="2" r="1.2" fill="#E4DADA" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dottedGrid)" />
      </Svg>

      {/* Ícones decorativos flutuando como na imagem */}
      <FloatingIcon Icon={IconPencil} top="7%" left="42%" color="#9CA3AF" size={24} rotate={-15} delay={0} />
      <FloatingIcon Icon={IconPointer} top="13%" left="45%" color="#F59E0B" size={22} rotate={-20} delay={300} />
      <FloatingIcon Icon={IconQuestionMark} top="18%" left="15%" color="#9CA3AF" size={24} rotate={10} delay={600} />
      <FloatingIcon Icon={IconWaveSine} top="28%" left="22%" color="#FDBA74" size={26} rotate={0} delay={200} />
      <FloatingIcon Icon={IconSparkles} top="12%" left="82%" color="#A78BFA" size={20} rotate={15} delay={500} />
      <FloatingIcon Icon={IconPointer} top="56%" left="10%" color="#F59E0B" size={22} rotate={-25} delay={400} />
      <FloatingIcon Icon={IconMessageCircle} top="68%" left="12%" color="#60A5FA" size={26} rotate={-10} delay={150} />
      <FloatingIcon Icon={IconCode} top="68%" left="88%" color="#9CA3AF" size={24} rotate={8} delay={700} />
    </ThemedView>
  );
}

// ============================================================================
// 4. COMPONENTE PRINCIPAL
// ============================================================================
export default function Home() {
  const { width, height } = useWindowDimensions();
  const [rightContainerSize, setRightContainerSize] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const { selectedGames } = useYachane();

  const progressAnim = useRef(new RNAnimated.Value(0)).current;
  const isPortrait = height >= width;

  useEffect(() => {
    RNAnimated.timing(progressAnim, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: false,
    }).start(() => {
      setIsLoading(false);
    });
  }, [progressAnim]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  if (isLoading) {
    return (
      <ThemedSafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ThemedView style={{ width: '80%', maxWidth: 300, alignItems: 'center', gap: 16 }}>
          <ThemedText style={{ fontFamily: 'Obviously-Demo-Bold', fontSize: 24, textAlign: 'center' }}>
            Chargement...
          </ThemedText>
          <View style={styles.progressBarContainer}>
            <RNAnimated.View style={[styles.progressBarFill, { width: progressWidth }]} />
          </View>
        </ThemedView>
      </ThemedSafeAreaView>
    );
  }

  // Calcula o tamanho do SVG respeitando largura E altura disponíveis
  const baseW = rightContainerSize.width > 0 ? rightContainerSize.width : (isPortrait ? width : width * 0.58);
  const baseH = rightContainerSize.height > 0 ? rightContainerSize.height : (isPortrait ? height * 0.4 : height * 0.85);
  const svgWidth = Math.min(baseW * (isPortrait ? 0.65 : 0.72), baseH * 0.95);
  const svgHeight = svgWidth * 0.85;

  return (
    <ThemedSafeAreaView style={{ flex: 1, width: '100%', height: '100%', paddingVertical: 0 }}>
      {/* Botão de alternar tema flutuando no topo direito */}
      <View style={styles.themeButtonWrapper}>
        <ThemeToggleButton />
      </View>

      {/* Conteúdo principal */}
      <View
        key={isPortrait ? 'portrait' : 'landscape'}
        style={{
          flex: 1,
          width: '100%',
          flexDirection: isPortrait ? 'column' : 'row',
        }}
      >
        {/* Coluna da Esquerda: Texto com efeito Typing e Botões */}
        <ThemedView
          style={{
            flex: isPortrait ? 1 : 0.42,
            minHeight: 0,
            minWidth: 0,
          }}
          lightColor="#F7F7F7"
        >
          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 24,
              paddingVertical: 24,
              gap: isPortrait ? 24 : 32,
            }}
          >
            <TypingTitle isPortrait={isPortrait} />

            <ThemedText
              style={{
                fontFamily: 'Obviously-Demo',
                fontSize: 15,
                lineHeight: 22,
                textAlign: 'center',
                opacity: 0.85,
              }}
            >
              Sélectionne une option la dessous{'\n'}
              et explore!{'\n'}
              l’aventure vous attends
            </ThemedText>

            <View
              style={{
                width: '100%',
                maxWidth: 190,
                gap: 12,
              }}
            >
              <Button
                onPress={() => {
                  const firstGame = selectedGames[0];
                  router.replace(
                    firstGame?.href ?? '/games/ayla/settings/SettingsScreen'
                  );
                }}
                style={styles.Button}
              >
                <Button.Icon icon={IconPlayerPlay} color="#18181B" />
                <Button.Title
                  style={{ fontFamily: 'Obviously-Demo', fontSize: 16 }}
                  color="#18181B"
                >
                  exercices
                </Button.Title>
              </Button>

              <Button
                onPress={() => {
                  router.replace('/games/yachane/book');
                }}
                style={styles.Button}
              >
                <Button.Icon icon={IconBook} color="#18181B" />
                <Button.Title
                  style={{ fontFamily: 'Obviously-Demo', fontSize: 16 }}
                  color="#18181B"
                >
                  livres
                </Button.Title>
              </Button>

              <Button
                onPress={() => {
                  router.replace('/games/yachane/settings/SettingsScreen');
                }}
                style={styles.Button}
              >
                <Button.Icon icon={IconSettings} color="#18181B" />
                <Button.Title
                  style={{ fontFamily: 'Obviously-Demo', fontSize: 16 }}
                  color="#18181B"
                >
                  settings
                </Button.Title>
              </Button>
            </View>
          </ScrollView>
        </ThemedView>

        {/* Coluna da Direita: Dotted Grid + Ícones Flutuantes + DinoBoy Centralizado */}
        <View
          style={{
            flex: isPortrait ? 0.75 : 0.58,
            minHeight: 0,
            minWidth: 0,
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
          }}
          onLayout={(event: LayoutChangeEvent) => {
            const { width: w, height: h } = event.nativeEvent.layout;
            setRightContainerSize({ width: w, height: h });
          }}
        >
          <DottedGridBackground />

          {svgWidth > 0 && (
            <SvgAsset
              name="DinoBoyOnABookSvg"
              width={svgWidth}
              height={svgHeight}
            />
          )}
        </View>
      </View>
    </ThemedSafeAreaView>
  );
}

const styles = StyleSheet.create({
  themeButtonWrapper: {
    position: 'absolute',
    top: 54,
    right: 46,
    zIndex: 20,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  cursor: {
    width: 3,
    height: 36,
    backgroundColor: '#18181B',
    marginLeft: 4,
    borderRadius: 2,
  },
  Button: {
    backgroundColor: '#FFFFFF',
    gap: 12,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  progressBarContainer: {
    width: '100%',
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'green',
    borderRadius: 6,
  },
});