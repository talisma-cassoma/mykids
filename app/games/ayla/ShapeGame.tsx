import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import Svg, { Path, Circle, Rect, Polygon } from 'react-native-svg';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
} from 'react-native-reanimated';
import { ThemedSafeAreaView } from '@/components/ThemedSafeAreaView';
import { GameHeader } from '@/components/Header';

// --- Types ---
type Point = { x: number; y: number };
type ShapeType = 'circle' | 'rectangle' | 'triangle';

interface DetectedShape {
  id: string;
  type: ShapeType;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

// --- Simple Shape Recognition Heuristic ---
function classifyStroke(points: Point[]): DetectedShape | null {
  if (points.length < 10) return null;

  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  let pathLength = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (i > 0) {
      pathLength += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    }
  }

  const width = Math.max(maxX - minX, 50);
  const height = Math.max(maxY - minY, 50);
  const boxPerimeter = 2 * (width + height);

  // Measure how close points stay to the center (low variance = circle)
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const avgRadius =
    points.reduce((sum, p) => sum + Math.hypot(p.x - cx, p.y - cy), 0) /
    points.length;
  const radiusVariance =
    points.reduce(
      (sum, p) => sum + Math.abs(Math.hypot(p.x - cx, p.y - cy) - avgRadius),
      0
    ) /
    points.length /
    avgRadius;

  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8'];
  const color = colors[Math.floor(Math.random() * colors.length)];

  let type: ShapeType = 'rectangle';

  if (radiusVariance < 0.18) {
    type = 'circle';
  } else if (pathLength < boxPerimeter * 0.85) {
    // Triangles usually have a shorter total stroke than their bounding box perimeter
    type = 'triangle';
  } else {
    type = 'rectangle';
  }

  return {
    id: Date.now().toString() + Math.random().toString(36).slice(2, 5),
    type,
    x: minX,
    y: minY,
    width,
    height,
    color,
  };
}

// --- Draggable Shape Component ---
const DraggableShape: React.FC<{ shape: DetectedShape }> = ({ shape }) => {
  const translateX = useSharedValue(shape.x);
  const translateY = useSharedValue(shape.y);
  const context = useSharedValue({ x: 0, y: 0 });

  const panGesture = Gesture.Pan()
    .onStart(() => {
      context.value = { x: translateX.value, y: translateY.value };
    })
    .onUpdate((event) => {
      translateX.value = context.value.x + event.translationX;
      translateY.value = context.value.y + event.translationY;
    });

  const animatedStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={animatedStyle}>
        <Svg width={shape.width + 10} height={shape.height + 10}>
          {shape.type === 'circle' && (
            <Circle
              cx={(shape.width + 10) / 2}
              cy={(shape.height + 10) / 2}
              r={Math.min(shape.width, shape.height) / 2}
              fill={shape.color}
              fillOpacity={0.7}
              stroke="#333"
              strokeWidth={3}
            />
          )}
          {shape.type === 'rectangle' && (
            <Rect
              x={5}
              y={5}
              width={shape.width}
              height={shape.height}
              rx={6}
              fill={shape.color}
              fillOpacity={0.7}
              stroke="#333"
              strokeWidth={3}
            />
          )}
          {shape.type === 'triangle' && (
            <Polygon
              points={`${(shape.width + 10) / 2},5 5,${shape.height + 5} ${
                shape.width + 5
              },${shape.height + 5}`}
              fill={shape.color}
              fillOpacity={0.7}
              stroke="#333"
              strokeWidth={3}
            />
          )}
        </Svg>
      </Animated.View>
    </GestureDetector>
  );
};

// --- Main Screen ---
export default function App() {
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [shapes, setShapes] = useState<DetectedShape[]>([]);

  const finishStroke = (points: Point[]) => {
    const detected = classifyStroke(points);
    if (detected) {
      setShapes((prev) => [...prev, detected]);
    }
    setCurrentPoints([]);
  };

  const addPoint = (x: number, y: number) => {
    setCurrentPoints((prev) => [...prev, { x, y }]);
  };

  // Drawing gesture on the background canvas
  const drawGesture = Gesture.Pan()
    .minDistance(1)
    .onStart((e) => {
      runOnJS(setCurrentPoints)([{ x: e.x, y: e.y }]);
    })
    .onUpdate((e) => {
      runOnJS(addPoint)(e.x, e.y);
    })
    .onEnd(() => {
      runOnJS(finishStroke)(currentPoints);
    });

  // Convert points array into an SVG path string
  const pathData = currentPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedSafeAreaView style={styles.container}>
        <GameHeader
          gameDescription="Dessine les formes"
          trophiesCount={0}
          settingsRoute="/games/ayla/settings/SettingsScreen"
          scoringRoute="/games/ayla/EndScreen"
          currentProfile={{
            name: 'Ayla',
            avatarSvgName: 'PrincessProfileAvatarSvg',
            startScreenRoute: '/games/ayla/StartScreen',
          }}
          otherProfile={{
            name: 'Dino',
            avatarSvgName: 'DinoProfileAvatarSvg',
            startScreenRoute: '/games/yachane/StartScreen',
          }}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.board}>
            <Text style={styles.instructionText}>
              Dessine un cercle, un carré ou un triangle !
            </Text>

            <View style={styles.canvasContainer}>
              <GestureDetector gesture={drawGesture}>
                <View style={StyleSheet.absoluteFill}>
                  <Svg style={StyleSheet.absoluteFill}>
                    {pathData ? (
                      <Path
                        d={pathData}
                        stroke="#222"
                        strokeWidth={4}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ) : null}
                  </Svg>
                </View>
              </GestureDetector>

              {shapes.map((shape) => (
                <DraggableShape key={shape.id} shape={shape} />
              ))}
            </View>

            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setShapes([])}
              activeOpacity={0.85}
            >
              <Text style={styles.clearText}>Effacer</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ThemedSafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    flexDirection: 'column',
    paddingBottom: 30,
  },
  board: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 10,
  },
  instructionText: {
    textAlign: 'center',
    marginBottom: 12,
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  canvasContainer: {
    position: 'relative',
    width: '100%',
    maxWidth: 720,
    height: 520,
    //backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  clearButton: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B6B',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 25,
  },
  clearText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});