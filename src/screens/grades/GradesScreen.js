import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import Header from "../../components/layout/Header";
import Background from "../../components/layout/Background";
import { AIBriefCard } from "../../components/ui";
import { useAIBrief } from "../../hooks/useAIBrief";
import { getMyGradesSummary } from "../../services/gradeService";
import { getMyCourseEnrollments } from "../../services/studentService";
import { styles, COLORS, RADIUS } from "./GradesScreen.styles";

// ── PROGRESS BAR ──────────────────────────────────────────
const ProgressBar = React.memo(function ProgressBar({ progress, colors }) {
  return (
  <View style={styles.progressTrack}>
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[
        styles.progressFill,
        { width: `${Math.min(100, Math.max(0, progress))}%` },
      ]}
    />
  </View>
  );
});

// ── COURSE CARD WITH INSTRUCTOR & WEIGHTS ──────────────────
const CourseCard = React.memo(function CourseCard({ item }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => setExpanded((v) => !v)}
      style={[
        styles.courseCard,
        expanded && {
          borderColor: `${COLORS.primary}66`,
          borderWidth: 1.5,
        },
      ]}
    >
      {/* Card header row */}
      <View style={styles.courseHeader}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.courseName}>{item.name}</Text>
          <Text style={styles.courseCode}>
            {item.code} • {item.credits} Credits{item.section ? ` • Sec ${item.section}` : ""}
          </Text>
          {item.instructor ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                marginTop: 4,
              }}
            >
              <MaterialIcons
                name="person-outline"
                size={13}
                color={COLORS.textSecondary}
              />
              <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>
                Instructor: {item.instructor}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Grade circle */}
        <View
          style={[
            styles.gradeCircle,
            {
              borderColor: item.gradeBorderColor,
              backgroundColor: `${item.gradeColor}10`,
            },
          ]}
        >
          <Text style={[styles.gradeText, { color: item.gradeColor }]}>
            {item.grade}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabel}>COURSE SCORE / MARKS</Text>
          <Text style={styles.progressLabel}>
            {item.marks !== undefined && item.marks !== null
              ? `${item.marks}%`
              : "In Progress"}
          </Text>
        </View>
        <ProgressBar progress={item.progress} colors={item.progressColors} />
      </View>

      {/* Stat pills */}
      <View style={styles.statRow}>
        <View style={styles.statPill}>
          <Text style={styles.statLabel}>TOTAL MARKS</Text>
          <Text style={styles.statValue}>
            {item.marks !== undefined && item.marks !== null
              ? `${item.marks}/100`
              : "-"}
          </Text>
        </View>
        <View style={styles.statPill}>
          <Text style={styles.statLabel}>GRADE POINTS</Text>
          <Text style={styles.statValue}>
            {item.gpa !== undefined && item.gpa !== null
              ? Number(item.gpa).toFixed(1)
              : "-"}
          </Text>
        </View>
        <View style={styles.statPill}>
          <Text style={styles.statLabel}>STATUS</Text>
          <Text style={styles.statValue}>
            {item.grade && item.grade !== "N/A" ? "Graded" : "Active"}
          </Text>
        </View>
      </View>

      {/* Assessment Weights Dropdown Section */}
      <View
        style={{
          marginTop: 10,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: "#F3F4F6",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: COLORS.textSecondary,
            }}
          >
            ASSESSMENT WEIGHTS &amp; DETAILS
          </Text>
          <MaterialIcons
            name={expanded ? "expand-less" : "expand-more"}
            size={18}
            color={COLORS.textSecondary}
          />
        </View>

        {expanded && (
          <View
            style={{
              marginTop: 8,
              backgroundColor: "#F9FAFB",
              borderRadius: 8,
              padding: 10,
              gap: 4,
            }}
          >
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 11, color: "#4B5563" }}>Midterm Weight:</Text>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#111827" }}>
                {item.weights?.mid ?? 30}%
              </Text>
            </View>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 11, color: "#4B5563" }}>Sessional Weight:</Text>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#111827" }}>
                {item.weights?.sessional ?? 20}%
              </Text>
            </View>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 11, color: "#4B5563" }}>Final Exam Weight:</Text>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#111827" }}>
                {item.weights?.final ?? 50}%
              </Text>
            </View>
            {Number(item.weights?.practical) > 0 && (
              <View
                style={{ flexDirection: "row", justifyContent: "space-between" }}
              >
                <Text style={{ fontSize: 11, color: "#4B5563" }}>Practical Lab:</Text>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#111827" }}>
                  {item.weights?.practical}%
                </Text>
              </View>
            )}
            {item.teacherEmail ? (
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  marginTop: 4,
                  paddingTop: 4,
                  borderTopWidth: 0.5,
                  borderTopColor: "#E5E7EB",
                }}
              >
                <Text style={{ fontSize: 11, color: "#4B5563" }}>Instructor Email:</Text>
                <Text style={{ fontSize: 11, color: COLORS.primary }}>
                  {item.teacherEmail}
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
});

const loadGradesData = async () => {
  const [gradesRes, enrollRes] = await Promise.all([
    getMyGradesSummary().catch(() => ({ courses: [] })),
    getMyCourseEnrollments().catch(() => []),
  ]);
  return { gradesRes, enrollRes };
};

export default function GradesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const aiBrief = useAIBrief("grades");

  const [summary, setSummary] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const { gradesRes, enrollRes } = await loadGradesData();
        if (!active) return;
        setErrorMsg(null);
        setSummary(gradesRes);
        setEnrollments(enrollRes);
      } catch (err) {
        console.error("Failed to load grades:", err);
        if (active) {
          setErrorMsg("Unable to retrieve grades and academic records.");
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    run();
    return () => {
      active = false;
    };
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const { gradesRes, enrollRes } = await loadGradesData();
      setSummary(gradesRes);
      setEnrollments(enrollRes);
    } catch (err) {
      console.error("Failed to load grades:", err);
      setErrorMsg("Unable to retrieve grades and academic records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    aiBrief.refresh?.();
  };

  // Merge summary courses and enrollments
  const enrollmentMap = new Map();
  enrollments.forEach((e) => {
    enrollmentMap.set(String(e.offering_id || e.course_id), e);
    if (e.course_code) {
      enrollmentMap.set(e.course_code, e);
    }
  });

  const courses = (summary?.courses || []).map((c, idx) => {
    const enrollInfo =
      enrollmentMap.get(String(c.offering_id)) ||
      enrollmentMap.get(c.course_code) ||
      {};

    const marks = c.marks !== undefined && c.marks !== null ? Number(c.marks) : null;
    const gpa = c.gpa !== undefined && c.gpa !== null ? Number(c.gpa) : null;

    let gradeColor = COLORS.primary;
    if (c.grade === "A" || c.grade === "A+") gradeColor = "#059669";
    else if (c.grade === "B" || c.grade === "B+") gradeColor = "#2563EB";
    else if (c.grade === "C") gradeColor = "#D97706";
    else if (c.grade === "F") gradeColor = "#DC2626";

    return {
      id: String(c.offering_id || c.course_code || idx),
      name: c.course_title || enrollInfo.course_title || "Course",
      code: c.course_code || enrollInfo.course_code || "",
      credits: c.credit_hours || enrollInfo.credit_hours || 3,
      section: enrollInfo.section || c.section || null,
      grade: c.grade || "N/A",
      marks,
      gpa,
      progress: marks || 0,
      gradeColor,
      gradeBorderColor: `${gradeColor}33`,
      progressColors: [gradeColor, "#9C6CF8"],
      instructor: enrollInfo.teacher_name || c.teacher_name || "",
      teacherEmail: enrollInfo.teacher_email || "",
      weights: {
        mid: Number(enrollInfo.mid_weight ?? 30),
        sessional: Number(enrollInfo.sessional_weight ?? 20),
        final: Number(enrollInfo.final_weight ?? 50),
        practical: Number(enrollInfo.practical_weight ?? 0),
      },
    };
  });

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Background />

      <Header title="Academic Performance" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 40 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* GPA Hero Card */}
        {summary && (
          <View style={styles.gpaHeroWrapper}>
            <View style={styles.gpaHero}>
              <View style={styles.gpaContent}>
                <Text style={styles.gpaLabel}>CURRENT SEMESTER GPA</Text>
                <View style={styles.gpaRow}>
                  <Text style={styles.gpaNumber}>
                    {summary.sgpa !== undefined && summary.sgpa !== null
                      ? Number(summary.sgpa).toFixed(2)
                      : "0.00"}
                  </Text>
                  <Text style={styles.gpaOutOf}>/ 4.00</Text>
                </View>
              </View>

              <View style={styles.gpaFooter}>
                <View style={styles.gpaFooterLeft}>
                  <MaterialIcons
                    name="trending-up"
                    size={18}
                    color={COLORS.primaryFixed}
                  />
                  <Text style={styles.gpaFooterText}>
                    Cumulative CGPA:{" "}
                    {summary.cgpa !== undefined && summary.cgpa !== null
                      ? Number(summary.cgpa).toFixed(2)
                      : "0.00"}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.goalButton}
                onPress={() => navigation.navigate("SetGPAGoal")}
                activeOpacity={0.85}
              >
                <MaterialIcons
                  name="emoji-events"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.goalButtonText}>Set CGPA Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {errorMsg && (
          <View
            style={{
              marginHorizontal: 16,
              marginBottom: 8,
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

        <AIBriefCard
          data={aiBrief.data}
          loading={aiBrief.loading}
          error={aiBrief.error}
          onRetry={aiBrief.refresh}
        />

        {/* View All Semester History Button */}
        <TouchableOpacity
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            paddingVertical: 12,
            backgroundColor: "#ffffff",
            borderRadius: RADIUS.full,
            borderWidth: 1.5,
            borderColor: COLORS.primary,
            marginVertical: 12,
            shadowColor: COLORS.primary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 4,
            elevation: 1,
          }}
          activeOpacity={0.7}
          onPress={() => navigation.navigate("AllSemestersScreen")}
        >
          <MaterialIcons name="history" size={20} color={COLORS.primary} />
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: COLORS.primary,
            }}
          >
            View All Semester Transcripts &amp; History
          </Text>
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Enrolled Course Performance</Text>
        </View>

        {loading ? (
          <View style={{ paddingVertical: 40, alignItems: "center" }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{ color: COLORS.textSecondary, marginTop: 10 }}>
              Loading courses and grades...
            </Text>
          </View>
        ) : courses.length === 0 ? (
          <View
            style={{
              paddingVertical: 30,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons
              name="school"
              size={36}
              color={COLORS.textTertiary}
            />
            <Text
              style={{
                color: COLORS.textSecondary,
                marginTop: 8,
                fontSize: 14,
                fontWeight: "600",
              }}
            >
              No course grades recorded for current semester.
            </Text>
          </View>
        ) : (
          courses.map((course) => (
            <CourseCard key={course.id} item={course} />
          ))
        )}
      </ScrollView>
    </View>
  );
}
