import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";

// ── Import your existing shared components ────────────────
import Header from "../../components/layout/Header";
import Background from "../../components/layout/Background";
import { ROUTES } from "../../navigation/routes";
import { s, C } from "./AllSemesters.styles";

// ── SVG PROGRESS RING ─────────────────────────────────────
// Mirrors: <svg class="w-20 h-20"> with animated stroke-dashoffset
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ProgressRing = ({ cgpa = 4.0, maxCgpa = 4.0 }) => {
  const SIZE = 80;
  const RADIUS = 34;
  const STROKE = 6;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const animVal = useRef(new Animated.Value(CIRCUMFERENCE)).current;

  useEffect(() => {
    const percent = cgpa / maxCgpa;
    const targetOffset = CIRCUMFERENCE - percent * CIRCUMFERENCE;
    Animated.timing(animVal, {
      toValue: targetOffset,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [cgpa]);

  const strokeDashoffset = animVal;

  return (
    <View style={s.ringWrapper}>
      <Svg width={SIZE} height={SIZE} style={s.ringSvg}>
        {/* Background track — white/20 */}
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="transparent"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={STROKE}
        />
        {/* Animated progress arc */}
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="transparent"
          stroke="#ffffff"
          strokeWidth={STROKE}
          strokeDasharray={`${CIRCUMFERENCE}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          // rotate -90deg so arc starts at top
          rotation="-90"
          origin={`${SIZE / 2}, ${SIZE / 2}`}
        />
      </Svg>
      {/* Center icon */}
      <View style={s.ringCenter}>
        <MaterialIcons name="auto-awesome" size={20} color="#ffffff" />
      </View>
    </View>
  );
};
const SemesterRow = ({ item, onPress }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isCurrent = item.isCurrent;
  const meta = `${item.term} • ${item.courses.length} Courses`;

  const onPressIn = () =>
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();

  const onPressOut = () =>
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={s.semRow}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${meta}, GPA ${item.gpa}`}
      >
        {/* Icon circle */}
        <View
          style={[
            s.semIcon,
            {
              backgroundColor: isCurrent ? C.primaryFixed : C.surfaceContainer,
            },
          ]}
        >
          <MaterialIcons
            name={isCurrent ? "school" : "history-edu"}
            size={20}
            color={isCurrent ? C.primary : C.onSurfaceVariant}
          />
        </View>

        {/* Text block */}
        <View style={s.semInfo}>
          <Text style={s.semName}>{item.name}</Text>
          <Text style={s.semMeta}>{meta}</Text>
        </View>

        {/* GPA block */}
        <View style={s.semGpaBlock}>
          <Text
            style={[
              s.semGpa,
              { color: isCurrent ? C.primary : C.onSurface },
            ]}
          >
            {item.gpa}
          </Text>
          <Text style={s.semGpaLabel}>GPA</Text>
        </View>

        <MaterialIcons
          name="chevron-right"
          size={20}
          color={C.onSurfaceVariant}
        />
      </Pressable>
    </Animated.View>
  );
};
const TrendCard = ({ semesters }) => {
  const records = semesters.filter(({ gpa }) => Number.isFinite(gpa)).slice(0, 5).reverse();

  return (
    <View style={s.trendCard}>
      <View style={s.trendTitleRow}>
        <MaterialIcons name="insights" size={18} color={C.secondary} />
        <Text style={s.trendTitle}>Semester GPAs</Text>
      </View>
      {records.length ? (
        <View style={s.chartRow}>
          {records.map(({ id, name, gpa }) => (
            <View key={id} style={s.chartBarWrapper} accessible accessibilityLabel={`${name}, GPA ${gpa}`}>
              <View style={[s.chartBar, { height: `${gpa / 4 * 100}%`, backgroundColor: C.primaryContainer }]} />
            </View>
          ))}
        </View>
      ) : (
        <Text style={s.trendBody}>No semester GPAs available yet.</Text>
      )}
    </View>
  );
};

const COLLAPSED_COUNT = 4;

export default function AllSemestersScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [showAll, setShowAll] = useState(false);

  const [summary, setSummary] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { getMyGradesSummary, getMyAllSemesters } = require("../../services/gradeService");
        const [sumRes, semRes] = await Promise.all([
          getMyGradesSummary(),
          getMyAllSemesters()
        ]);

        setSummary(sumRes);
        
        setSemesters(Array.isArray(semRes) ? semRes : []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const displayed = showAll
    ? semesters
    : semesters.slice(0, COLLAPSED_COUNT);

  if (loading) {
    return (
      <View style={[s.screen, { paddingTop: insets.top }]}>
        <Background />
        <Header title="All Semesters" showBack />
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: "#fff" }}>Loading academic record...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Background />

      <Header title="All Semesters" showBack />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.scrollContent,
          { paddingBottom: 30 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.pageHeader}>
          <Text style={s.pageTitle}>Academic Performance</Text>
          <Text style={s.pageSubtitle}>
            Detailed breakdown of your scholastic journey.
          </Text>
        </View>

        {summary && (
          <View style={s.heroWrapper}>
            <LinearGradient
              colors={[C.primary, C.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.heroGradient}
            >
              <View style={s.orbTopRight} />
              <View style={s.orbBottomLeft} />

              <View style={s.heroContent}>
                <View style={s.heroLeft}>
                  <View style={s.cgpaBlock}>
                    <Text style={s.cgpaLabel}>CURRENT CGPA</Text>
                    <View style={s.cgpaValueRow}>
                      <Text style={s.cgpaNumber}>{summary.cgpa}</Text>
                      <Text style={s.cgpaOutOf}>/ 4.00</Text>
                    </View>
                  </View>

                  {Number.isFinite(summary.gpaGoal) && summary.gpaGoal > 0 && (
                    <View style={s.goalBox}>
                      <Text style={s.goalLabel}>GOAL PROGRESS</Text>
                      <View style={s.goalRow}>
                        <View style={s.goalTrack}>
                          <View style={[s.goalFill, {
                            width: `${Math.min(100, (summary.cgpa / summary.gpaGoal) * 100)}%`,
                          }]} />
                        </View>
                        <Text style={s.goalTarget}>{summary.gpaGoal.toFixed(2)} Target</Text>
                      </View>
                    </View>
                  )}
                </View>

                <View style={s.heroRight}>
                  <ProgressRing cgpa={summary.cgpa} maxCgpa={4.0} />
                  <Text style={s.deanLabel}>{summary.academicStanding?.standing}</Text>
                </View>
              </View>

              {semesters.length > 0 && Number.isFinite(summary.sgpa) && (
                <View style={s.insightBanner}>
                  <MaterialIcons name="psychology" size={16} color="#ffffff" />
                  <Text style={s.insightText}>Latest SGPA: {summary.sgpa.toFixed(2)}</Text>
                </View>
              )}
            </LinearGradient>
          </View>
        )}

        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Semester History</Text>
            <TouchableOpacity style={s.downloadBtn} activeOpacity={0.7}>
              <Text style={s.downloadText}>DOWNLOAD TRANSCRIPT</Text>
              <MaterialIcons name="download" size={14} color={C.primary} />
            </TouchableOpacity>
          </View>

          <View style={s.semList}>
            {displayed.map((item) => (
              <SemesterRow
                key={item.id}
                item={item}
                onPress={() =>
                  navigation.navigate(ROUTES.SEMESTER_DETAIL, {
                    semesterData: item,
                  })
                }
              />
            ))}
          </View>

          {semesters.length > COLLAPSED_COUNT && (
            <TouchableOpacity
              style={s.showMoreBtn}
              activeOpacity={0.7}
              onPress={() => setShowAll((v) => !v)}
            >
              <Text style={s.showMoreText}>
                {showAll ? "Show Less" : "Show Full History"}
              </Text>
              <MaterialIcons
                name={showAll ? "expand-less" : "expand-more"}
                size={20}
                color={C.primary}
              />
            </TouchableOpacity>
          )}
        </View>

        <TrendCard semesters={semesters} />
      </ScrollView>
    </View>
  );
}

// ── STYLES ────────────────────────────────────────────────
