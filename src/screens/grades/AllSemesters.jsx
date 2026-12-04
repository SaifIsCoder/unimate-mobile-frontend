import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import Header from "../../components/layout/Header";
import Background from "../../components/layout/Background";
import { ROUTES } from "../../navigation/routes";
import {
  getMyGradesSummary,
  getMyAllSemesters,
} from "../../services/gradeService";
import { s, C } from "./AllSemesters.styles";

// ── SVG PROGRESS RING ─────────────────────────────────────
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ProgressRing = ({ cgpa = 0.0, maxCgpa = 4.0 }) => {
  const SIZE = 80;
  const RADIUS = 34;
  const STROKE = 6;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const [animVal] = useState(() => new Animated.Value(CIRCUMFERENCE));

  useEffect(() => {
    const percent = Math.min(1, Math.max(0, cgpa / maxCgpa));
    const targetOffset = CIRCUMFERENCE - percent * CIRCUMFERENCE;
    Animated.timing(animVal, {
      toValue: targetOffset,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [cgpa, maxCgpa, CIRCUMFERENCE, animVal]);

  return (
    <View style={s.ringWrapper}>
      <Svg width={SIZE} height={SIZE} style={s.ringSvg}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="transparent"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={STROKE}
        />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="transparent"
          stroke="#ffffff"
          strokeWidth={STROKE}
          strokeDasharray={`${CIRCUMFERENCE}`}
          strokeDashoffset={animVal}
          strokeLinecap="round"
          rotation="-90"
          origin={`${SIZE / 2}, ${SIZE / 2}`}
        />
      </Svg>
      <View style={s.ringCenter}>
        <MaterialIcons name="auto-awesome" size={20} color="#ffffff" />
      </View>
    </View>
  );
};

const SemesterRow = ({ item, onPress }) => {
  const [scaleAnim] = useState(() => new Animated.Value(1));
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

        <View style={s.semInfo}>
          <Text style={s.semName}>{item.name}</Text>
          <Text style={s.semMeta}>{meta}</Text>
        </View>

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

const TrendCard = ({ history = [] }) => {
  if (history.length === 0) return null;

  return (
    <View style={s.trendCard}>
      <View style={s.trendWatermark}>
        <MaterialIcons name="auto-graph" size={48} color={C.secondary} />
      </View>

      <View style={s.trendTitleRow}>
        <MaterialIcons name="insights" size={18} color={C.secondary} />
        <Text style={s.trendTitle}>Academic Trend &amp; Standing</Text>
      </View>

      <Text style={s.trendBody}>
        You have recorded grades across{" "}
        <Text style={s.trendHighlight}>{history.length} semester(s)</Text>.
        Keep consistent attendance and submissions to maintain your standing!
      </Text>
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
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [sumRes, semRes] = await Promise.all([
        getMyGradesSummary().catch(() => null),
        getMyAllSemesters().catch(() => ({})),
      ]);

      setSummary(sumRes);

      // Map backend semesters to frontend format
      const history = Object.entries(semRes || {})
        .map(([semNum, courses]) => {
          const courseList = Array.isArray(courses) ? courses : [];
          const totalCourseGpa = courseList.reduce(
            (acc, c) => acc + Number(c.gpa || 0),
            0
          );
          const computedGpa =
            courseList.length > 0
              ? (totalCourseGpa / courseList.length).toFixed(2)
              : "0.00";

          return {
            id: String(semNum),
            name: `Semester ${semNum}`,
            term: `Semester ${semNum}`,
            gpa: computedGpa,
            isCurrent: false,
            finalNumbersUpdated: true,
            courses: courseList.map((c, cIdx) => ({
              id: c.code || String(cIdx),
              name: c.course || c.title || "Course",
              code: c.code || "",
              creditHours: Number(c.credit_hours || c.credits || 3),
              letter: c.grade || "N/A",
              gpaPoints: c.gpa !== undefined ? Number(c.gpa) : null,
              letterVariant:
                c.grade === "A" || c.grade === "A+"
                  ? "green"
                  : c.grade === "B"
                  ? "blue"
                  : "purple",
              progress: Number(c.marks || 0),
              progressVariant: "green",
              midterm: c.midterm !== undefined ? `${c.midterm}` : "-",
              assignments: c.sessional !== undefined ? `${c.sessional}` : "-",
              total: c.marks !== undefined ? `${c.marks}%` : "-",
              teacher: c.teacher_name || "",
            })),
          };
        })
        .reverse();

      if (history.length > 0) {
        history[0].isCurrent = true;
      }

      setSemesters(history);
    } catch (e) {
      console.error("Failed to load academic records:", e);
      setErrorMsg("Failed to synchronize academic transcripts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      getMyGradesSummary().catch(() => null),
      getMyAllSemesters().catch(() => ({})),
    ])
      .then(([sumRes, semRes]) => {
        if (!active) return;
        setSummary(sumRes);

        const history = Object.entries(semRes || {})
          .map(([semNum, courses]) => {
            const courseList = Array.isArray(courses) ? courses : [];
            const totalCourseGpa = courseList.reduce(
              (acc, c) => acc + Number(c.gpa || 0),
              0
            );
            const computedGpa =
              courseList.length > 0
                ? (totalCourseGpa / courseList.length).toFixed(2)
                : "0.00";

            return {
              id: String(semNum),
              name: `Semester ${semNum}`,
              term: `Semester ${semNum}`,
              gpa: computedGpa,
              isCurrent: false,
              finalNumbersUpdated: true,
              courses: courseList.map((c, cIdx) => ({
                id: c.code || String(cIdx),
                name: c.course || c.title || "Course",
                code: c.code || "",
                creditHours: Number(c.credit_hours || c.credits || 3),
                letter: c.grade || "N/A",
                gpaPoints: c.gpa !== undefined ? Number(c.gpa) : null,
                letterVariant:
                  c.grade === "A" || c.grade === "A+"
                    ? "green"
                    : c.grade === "B"
                    ? "blue"
                    : "purple",
                progress: Number(c.marks || 0),
                progressVariant: "green",
                midterm: c.midterm !== undefined ? `${c.midterm}` : "-",
                assignments: c.sessional !== undefined ? `${c.sessional}` : "-",
                total: c.marks !== undefined ? `${c.marks}%` : "-",
                teacher: c.teacher_name || "",
              })),
            };
          })
          .reverse();

        if (history.length > 0) {
          history[0].isCurrent = true;
        }

        setSemesters(history);
      })
      .catch((e) => {
        if (active) {
          console.error("Failed to load academic records:", e);
          setErrorMsg("Failed to synchronize academic transcripts.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const displayed = showAll
    ? semesters
    : semesters.slice(0, COLLAPSED_COUNT);

  const cgpaNumber =
    summary?.cgpa !== undefined && summary?.cgpa !== null
      ? Number(summary.cgpa).toFixed(2)
      : "0.00";
  const sgpaNumber =
    summary?.sgpa !== undefined && summary?.sgpa !== null
      ? Number(summary.sgpa).toFixed(2)
      : "0.00";
  const hasGoal = summary?.gpaGoal !== undefined && summary?.gpaGoal !== null;
  const goalTarget = hasGoal ? Number(summary.gpaGoal).toFixed(2) : null;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Background />

      <Header title="All Semesters" showBack />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.scrollContent,
          { paddingBottom: 40 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[C.primary]}
          />
        }
      >
        <View style={s.pageHeader}>
          <Text style={s.pageTitle}>Academic Performance</Text>
          <Text style={s.pageSubtitle}>
            Detailed transcript history across all completed and active semesters.
          </Text>
        </View>

        {errorMsg && (
          <View
            style={{
              marginBottom: 12,
              padding: 10,
              backgroundColor: "#fef2f2",
              borderRadius: 8,
              borderWidth: 1,
              borderColor: "#fecaca",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#dc2626", fontSize: 12, flex: 1 }}>
              {errorMsg}
            </Text>
            <TouchableOpacity onPress={onRefresh}>
              <Text
                style={{
                  color: "#dc2626",
                  fontWeight: "700",
                  fontSize: 12,
                  marginLeft: 8,
                }}
              >
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Hero Card */}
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
                    <Text style={s.cgpaNumber}>{cgpaNumber}</Text>
                    <Text style={s.cgpaOutOf}>/ 4.00</Text>
                  </View>
                </View>

                {hasGoal ? (
                  <View style={s.goalBox}>
                    <Text style={s.goalLabel}>GOAL TARGET</Text>
                    <View style={s.goalRow}>
                      <View style={s.goalTrack}>
                        <View
                          style={[
                            s.goalFill,
                            {
                              width: `${Math.min(
                                100,
                                Math.max(0, (Number(cgpaNumber) / Number(goalTarget)) * 100)
                              )}%`,
                            },
                          ]}
                        />
                      </View>
                      <Text style={s.goalTarget}>{goalTarget} Target</Text>
                    </View>
                  </View>
                ) : (
                  <View style={s.goalBox}>
                    <Text style={s.goalLabel}>GOAL TARGET</Text>
                    <Text style={[s.goalTarget, { opacity: 0.7 }]}>No goal configured</Text>
                  </View>
                )}
              </View>

              <View style={s.heroRight}>
                <ProgressRing cgpa={Number(cgpaNumber)} maxCgpa={4.0} />
                <Text style={s.deanLabel}>
                  {Number(cgpaNumber) >= 3.5 ? "DEAN'S LIST" : "IN GOOD STANDING"}
                </Text>
              </View>
            </View>

            <View style={s.insightBanner}>
              <MaterialIcons name="psychology" size={16} color="#ffffff" />
              <Text style={s.insightText}>
                Latest Semester SGPA is {sgpaNumber}. Keep up consistent coursework!
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Semester History Section */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Semester History &amp; Transcripts</Text>
          </View>

          {loading ? (
            <View style={{ paddingVertical: 30, alignItems: "center" }}>
              <ActivityIndicator size="small" color={C.primary} />
              <Text style={{ marginTop: 8, color: C.onSurfaceVariant }}>
                Loading transcripts...
              </Text>
            </View>
          ) : semesters.length === 0 ? (
            <View
              style={{
                paddingVertical: 30,
                alignItems: "center",
                backgroundColor: C.surfaceContainer,
                borderRadius: 12,
              }}
            >
              <MaterialIcons
                name="history-edu"
                size={36}
                color={C.onSurfaceVariant}
              />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: C.onSurface,
                  marginTop: 6,
                }}
              >
                No Historical Semesters Found
              </Text>
              <Text style={{ fontSize: 12, color: C.onSurfaceVariant, marginTop: 2 }}>
                Previous completed semesters will appear here in chronological order.
              </Text>
            </View>
          ) : (
            <>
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
            </>
          )}
        </View>

        <TrendCard history={semesters} />
      </ScrollView>
    </View>
  );
}
