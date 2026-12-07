import React, { useState, useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { IconArrowRight, IconMapPinFilled } from '@tabler/icons-react-native';
import { SvgAsset } from '@/components/SvgAssets';
import statisticsData from './stastitics.json';
import { router } from 'expo-router';

const COLORS = {
  orange: '#F8B041',
  green: '#34C759',
  red: '#E0525E',
  rowCream: '#FDF3E3',
  pinBlue: '#69C9F5',
  pinBlueLight: '#B6E6FC',
  black: '#111111',
  textDark: '#222222',
  textMuted: '#8E8E93',
  border: '#E2E2E2',
  white: '#FFFFFF',
};

const FONTS = {
  display: 'Obviously-Demo-Bold',
  body: 'Noto Sans Georgian',
};

// Base mobile reference width (iPhone 13/14 = 390pt)
const BASE_WIDTH = 390;

interface StatItem {
  value: string;
  mastered: boolean;
  errors: number;
  successes: number;
}

interface DailyQuestStatsScreenProps {
  onContinue?: () => void;
}

export default function DailyQuestStatsScreen({
  onContinue,
}: DailyQuestStatsScreenProps) {
  const { width } = useWindowDimensions();

  // Responsive scaler capped so tablet sizes look balanced and proportional
  const scaleFactor = useMemo(() => {
    const rawScale = width / BASE_WIDTH;
    // Phones stay ~1.0x, tablets (768px - 1024px) scale smoothly up to ~1.45x
    return Math.min(Math.max(rawScale, 0.9), 1.45);
  }, [width]);

  const rf = (size: number) => Math.round(size * scaleFactor);
  const styles = useMemo(() => createStyles(rf), [scaleFactor]);

  const [selectedDay, setSelectedDay] = useState<number>(
    statisticsData.defaultSelectedDay
  );

  const dayKey = String(selectedDay) as keyof typeof statisticsData.dailyStats;
  const currentStats =
    statisticsData.dailyStats[dayKey] || statisticsData.dailyStats.default;

  const [selectedNumber, setSelectedNumber] = useState<string>(
    currentStats.numbersModule.defaultSelectedItem
  );
  const [selectedLetter, setSelectedLetter] = useState<string>(
    currentStats.alphabetModule.defaultSelectedItem
  );

  useEffect(() => {
    setSelectedNumber(currentStats.numbersModule.defaultSelectedItem);
    setSelectedLetter(currentStats.alphabetModule.defaultSelectedItem);
  }, [selectedDay, currentStats]);

  const activeNumberStat =
    currentStats.numbersModule.items.find(
      (item) => item.value === selectedNumber
    ) || currentStats.numbersModule.items[0];

  const activeLetterStat =
    currentStats.alphabetModule.items.find(
      (item) => item.value === selectedLetter
    ) || currentStats.alphabetModule.items[0];

  const renderTileGrid = (
    items: StatItem[],
    selectedValue: string,
    onSelect: (val: string) => void
  ) => {
    const rows: StatItem[][] = [];
    for (let i = 0; i < items.length; i += 9) {
      rows.push(items.slice(i, i + 9));
    }

    return (
      <View style={styles.gridContainer}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.gridRow}>
            {row.map((item) => {
              const isSelected = item.value === selectedValue;
              return (
                <TouchableOpacity
                  key={item.value}
                  activeOpacity={0.8}
                  onPress={() => onSelect(item.value)}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: item.mastered
                        ? COLORS.green
                        : COLORS.red,
                    },
                    isSelected && styles.tileSelected,
                  ]}
                >
                  <Text style={styles.tileText}>{item.value}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  const renderHistogram = (stat: StatItem) => {
    const maxVal = Math.max(stat.errors, stat.successes, 6);
    const maxBarHeight = rf(36);
    const redHeight = Math.max(rf(6), (stat.errors / maxVal) * maxBarHeight);
    const greenHeight = Math.max(
      rf(6),
      (stat.successes / maxVal) * maxBarHeight
    );

    return (
      <View style={styles.detailCardRow}>
        {/* Big Selected Value Box */}
        <View
          style={[
            styles.bigValueBox,
            {
              backgroundColor: stat.mastered ? COLORS.green : COLORS.red,
            },
          ]}
        >
          <Text style={styles.bigValueText}>{stat.value}</Text>
        </View>

        {/* Mini Bar Chart */}
        <View style={styles.chartWrapper}>
          <Text style={styles.todayLabel}>aujourd'hui</Text>
          <View style={styles.barsContainer}>
            <View style={styles.barColumn}>
              <View
                style={[
                  styles.bar,
                  { height: redHeight, backgroundColor: COLORS.red },
                ]}
              />
              <Text style={styles.barAxisLabel}>{stat.errors}</Text>
            </View>
            <View style={styles.barColumn}>
              <View
                style={[
                  styles.bar,
                  { height: greenHeight, backgroundColor: COLORS.green },
                ]}
              />
              <Text style={styles.barAxisLabel}>{stat.successes}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const avatarSize = rf(160);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Scrollable Statistics Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Princess Avatar */}
        <View style={styles.avatarContainer}>
          <SvgAsset
            name="PrincessProfileAvatarSvg"
            width={avatarSize}
            height={avatarSize}
            style={{ aspectRatio: 1 / 1 }}
          />
        </View>

        {/* Title & Subtitle */}
        <Text style={styles.mainTitle}>Quete du jour</Text>
        <Text style={styles.subtitle}>
          clique sur le jours du calendrier pour{'\n'}trouver les statistiques du
          jours
        </Text>

        {/* Calendar Card */}
        <View style={styles.calendarCard}>
          <Text style={styles.monthTitle}>{statisticsData.monthLabel}</Text>

          {/* Weekday Headers */}
          <View style={styles.weekHeaderRow}>
            {statisticsData.weekDays.map((dayName) => (
              <Text key={dayName} style={styles.weekDayText}>
                {dayName}
              </Text>
            ))}
          </View>

          {/* Calendar Rows */}
          {statisticsData.calendarWeeks.map((week, weekIdx) => {
            const isStreakRow = week.every((d) => d.status === 'streak');
            return (
              <View
                key={weekIdx}
                style={[
                  styles.calendarRow,
                  isStreakRow ? styles.streakRow : styles.normalRow,
                ]}
              >
               {week.map((cell, cellIdx) => {
                  const isSelected =
                    cell.day !== null && cell.day === selectedDay;
                  const isPinned = cell.status === 'pinned';

                  const dayNumberText =
                    cell.day !== null ? (
                      <Text
                        style={[
                          styles.dayText,
                          isStreakRow && styles.streakDayText,
                          isPinned && styles.pinnedDayText,
                          isSelected &&
                            !isPinned &&
                            !isStreakRow &&
                            styles.selectedNormalDayText,
                        ]}
                      >
                        {cell.day}
                      </Text>
                    ) : null;

                  return (
                    <TouchableOpacity
                      key={cellIdx}
                      disabled={cell.day === null}
                      onPress={() => cell.day && setSelectedDay(cell.day)}
                      style={styles.dayCell}
                      activeOpacity={0.75}
                    >
                      {isPinned ? (
                        <View
                          style={[
                            styles.pinnedCircle,
                            {
                              width: rf(24),
                              height: rf(24),
                              borderRadius: rf(12),
                              backgroundColor: isSelected
                                ? COLORS.pinBlue
                                : COLORS.pinBlueLight,
                            },
                          ]}
                        >
                          {dayNumberText}
                        </View>
                      ) : (
                        dayNumberText
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })}
        </View>

        {/* MODULE 1: LES CHIFFRES */}
        <View style={styles.moduleSection}>
          <View style={styles.moduleBadge}>
            <Text style={styles.moduleBadgeText}>
              {currentStats.numbersModule.badge}
            </Text>
          </View>

          <Text style={styles.descriptionText}>
            Histogramme du jeu{' '}
            <Text style={styles.orangeHighlight}>
              {currentStats.numbersModule.gameTitle}
            </Text>{' '}
            le vert représente les chiffres qu'elle domine et le rouge les
            chiffres qu'elle trouve encore des dificultés
          </Text>

          {renderTileGrid(
            currentStats.numbersModule.items,
            selectedNumber,
            setSelectedNumber
          )}

          {renderHistogram(activeNumberStat)}
        </View>

        {/* MODULE 2: L'ALPHABET */}
        <View style={styles.moduleSection}>
          <View style={styles.moduleBadge}>
            <Text style={styles.moduleBadgeText}>
              {currentStats.alphabetModule.badge}
            </Text>
          </View>

          <Text style={styles.descriptionText}>
            Histogramme du jeu{' '}
            <Text style={styles.orangeHighlight}>
              {currentStats.alphabetModule.gameTitle}
            </Text>{' '}
            le vert représente les lettres qu'elle domine et le rouge les
            chiffres qu'elle trouve encore des dificultés
          </Text>

          {renderTileGrid(
            currentStats.alphabetModule.items,
            selectedLetter,
            setSelectedLetter
          )}

          {renderHistogram(activeLetterStat)}

          <Text style={styles.footerSummaryText}>
            Dans le jeu{' '}
            <Text style={styles.orangeHighlight}>
              {currentStats.alphabetModule.summary.gameName}
            </Text>{' '}
            ,{'\n'}
            <Text style={styles.boldText}>
              {currentStats.alphabetModule.summary.childName} a pris{' '}
              {currentStats.alphabetModule.summary.duration} aujourd'hui
            </Text>{' '}
            (dans son{'\n'}dernier essai) voir le graph. L'idéale serait{' '}
            {currentStats.alphabetModule.summary.idealDuration}
          </Text>
        </View>
      </ScrollView>

      {/* Fixed Bottom Action Outside ScrollView */}
      <View style={styles.bottomFooter}>
        <TouchableOpacity
          style={styles.continueButton}
          activeOpacity={0.85}
          onPress={() => {router.replace('/games/ayla/StartScreen')}}
        >
          <Text style={styles.continueButtonText}>Continuer</Text>
          <IconArrowRight size={rf(16)} color={COLORS.white} strokeWidth={2.5} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (rf: (size: number) => number) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: COLORS.white,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      alignItems: 'center',
      paddingHorizontal: rf(24),
      paddingTop: rf(12),
      paddingBottom: rf(24),
    },
    avatarContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: rf(8),
    },
    mainTitle: {
      fontFamily: FONTS.display,
      fontSize: rf(22),
      fontWeight: '800',
      color: COLORS.black,
      textAlign: 'center',
      marginBottom: rf(8),
    },
    subtitle: {
      fontFamily: FONTS.body,
      fontSize: rf(11),
      lineHeight: rf(15),
      color: COLORS.textDark,
      textAlign: 'center',
      marginBottom: rf(18),
    },
    calendarCard: {
      width: '100%',
      maxWidth: rf(330),
      backgroundColor: COLORS.white,
      borderRadius: rf(16),
      borderWidth: 1,
      borderColor: COLORS.border,
      paddingVertical: rf(14),
      paddingHorizontal: rf(14),
      marginBottom: rf(24),
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 2,
    },
    monthTitle: {
      fontFamily: FONTS.body,
      fontSize: rf(13),
      fontWeight: '700',
      color: COLORS.textDark,
      textAlign: 'center',
      marginBottom: rf(12),
    },
    weekHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: rf(8),
      paddingHorizontal: rf(4),
    },
    weekDayText: {
      flex: 1,
      textAlign: 'center',
      fontFamily: FONTS.body,
      fontSize: rf(11),
      fontWeight: '700',
      color: COLORS.textMuted,
    },
    calendarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: rf(26),
      borderRadius: rf(13),
      marginVertical: rf(4),
      paddingHorizontal: rf(4),
    },
    streakRow: {
      backgroundColor: COLORS.orange,
    },
    normalRow: {
      backgroundColor: COLORS.rowCream,
    },
   dayCell: {
      flex: 1,
      height: rf(28),
      alignItems: 'center',
      justifyContent: 'center',
    },
    pinnedCircle: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayText: {
      fontFamily: FONTS.body,
      fontSize: rf(11),
      lineHeight: rf(14),
      fontWeight: '700',
      color: COLORS.orange,
      textAlign: 'center',
      includeFontPadding: false,
    },
    streakDayText: {
      color: COLORS.white,
    },
    pinnedDayText: {
      color: COLORS.white,
      fontSize: rf(10),
      lineHeight: rf(12),
    },
    selectedNormalDayText: {
      color: COLORS.black,
      textDecorationLine: 'underline',
    },
    moduleSection: {
      width: '100%',
      maxWidth: rf(330),
      alignItems: 'center',
      marginBottom: rf(26),
    },
    moduleBadge: {
      backgroundColor: COLORS.green,
      paddingHorizontal: rf(18),
      paddingVertical: rf(5),
      borderRadius: rf(14),
      marginBottom: rf(14),
    },
    moduleBadgeText: {
      fontFamily: FONTS.body,
      fontSize: rf(10),
      fontWeight: '700',
      color: COLORS.white,
      letterSpacing: 0.4,
    },
    descriptionText: {
      fontFamily: FONTS.body,
      fontSize: rf(10),
      lineHeight: rf(14),
      color: COLORS.textDark,
      textAlign: 'center',
      paddingHorizontal: rf(10),
      marginBottom: rf(14),
    },
    orangeHighlight: {
      color: COLORS.orange,
      fontWeight: '700',
    },
    boldText: {
      fontWeight: '700',
      color: COLORS.black,
    },
    gridContainer: {
      alignItems: 'center',
      gap: rf(3),
      marginBottom: rf(16),
    },
    gridRow: {
      flexDirection: 'row',
      gap: rf(3),
    },
    tile: {
      width: rf(24),
      height: rf(22),
      borderRadius: rf(3),
      alignItems: 'center',
      justifyContent: 'center',
    },
    tileSelected: {
      borderWidth: 2,
      borderColor: COLORS.orange,
    },
    tileText: {
      fontFamily: FONTS.body,
      fontSize: rf(10),
      fontWeight: '700',
      color: COLORS.white,
    },
    detailCardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: rf(16),
    },
    bigValueBox: {
      width: rf(68),
      height: rf(44),
      borderRadius: rf(8),
      borderWidth: 2,
      borderColor: COLORS.orange,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bigValueText: {
      fontFamily: FONTS.display,
      fontSize: rf(22),
      fontWeight: '800',
      color: COLORS.white,
    },
    chartWrapper: {
      alignItems: 'flex-start',
    },
    todayLabel: {
      fontFamily: FONTS.body,
      fontSize: rf(8),
      color: COLORS.orange,
      marginBottom: rf(2),
    },
    barsContainer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: rf(12),
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
      paddingHorizontal: rf(4),
      paddingBottom: rf(2),
      height: rf(40),
    },
    barColumn: {
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    bar: {
      width: rf(9),
      borderTopLeftRadius: rf(2),
      borderTopRightRadius: rf(2),
    },
    barAxisLabel: {
      position: 'absolute',
      bottom: -rf(13),
      fontFamily: FONTS.body,
      fontSize: rf(7.5),
      color: COLORS.textMuted,
    },
    footerSummaryText: {
      fontFamily: FONTS.body,
      fontSize: rf(10),
      lineHeight: rf(14),
      color: COLORS.textDark,
      textAlign: 'center',
      marginTop: rf(22),
      paddingHorizontal: rf(8),
    },
    bottomFooter: {
      backgroundColor: COLORS.white,
      paddingVertical: rf(14),
      alignItems: 'center',
      justifyContent: 'center',
    },
    continueButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.black,
      paddingHorizontal: rf(22),
      paddingVertical: rf(10),
      borderRadius: rf(20),
      gap: rf(6),
    },
    continueButtonText: {
      fontFamily: FONTS.body,
      fontSize: rf(12),
      fontWeight: '700',
      color: COLORS.white,
    },
  });