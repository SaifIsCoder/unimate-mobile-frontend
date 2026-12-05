// ─── HOME SCREEN (FULL REWRITE) ───────────────────────────────────────────
// Sections: Header → AI Brief → Classes Banner → Attendance Alert → Tasks → Upcoming

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Animated,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../theme";
import { AIBriefCard } from "../components/ui";
import { useAIBrief } from "../hooks/useAIBrief";
import Header from "../components/layout/Header";
import { getTodaySchedule } from "../services/academicService";
import { getMyAttendance } from "../services/attendanceService";
import { listMyAssignments } from "../services/taskService";
import { listUpcomingEvents } from "../services/communicationService";
import { useUser } from "../context/UserContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Background from "../components/layout/Background";
import { styles, alertStyles, taskStyles, eventStyles } from "./HomeScreen.styles";

// ─── Animated press wrapper ──────────────────────────────────────────────────
const Pressable = ({ onPress, style, children }) => {
  const [scale] = useState(() => new Animated.Value(1));
  const press = () => {
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.97,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
    onPress?.();
  };
  return (
    <TouchableOpacity onPress={press} activeOpacity={1}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
};

const formatTime = (timeStr) => {
  if (!timeStr) return "";
  if (timeStr.includes("T")) {
    return timeStr.split("T")[1].substring(0, 5);
  }
  return timeStr.substring(0, 5);
};

const ClassesBanner = React.memo(function ClassesBanner({ navigation, scheduleData }) {
  const { classes = [], classCount = 0 } = scheduleData || {};
  const activeClasses = classes.filter((c) => c.status !== "cancelled");
  const nextClass =
    activeClasses.find((c) => c.status === "next" || c.status === "upcoming") ||
    activeClasses[0];

  const courseTitle = nextClass
    ? nextClass.courseName || nextClass.course_title || nextClass.name || "Class"
    : "";
  const classTime = nextClass
    ? formatTime(nextClass.startTime || nextClass.start_time)
    : "";
  const room = nextClass?.room || "TBA";

  return (
    <Pressable
      onPress={() => navigation.navigate("Schedule")}
      style={styles.bannerWrapper}
    >
      <LinearGradient
        colors={["#5b21b6", "#7c3aed", "#6d28d9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.bannerCircle1} />
        <View style={styles.bannerCircle2} />

        <View style={styles.bannerTop}>
          <View style={styles.bannerDatePill}>
            <View style={styles.bannerDateRow}>
              <MaterialIcons
                name="calendar-month"
                size={12}
                color="rgba(255,255,255,0.9)"
              />
              <Text style={styles.bannerDateText}>
                {scheduleData?.dayOfWeek || "Today"}
              </Text>
            </View>
          </View>
          <View style={styles.bannerCountBox}>
            <Text style={styles.bannerCountNum}>{classCount}</Text>
            <Text style={styles.bannerCountLabel}>classes</Text>
          </View>
        </View>

        <Text style={styles.bannerTitle}>{classCount} Classes Today</Text>
        {nextClass ? (
          <Text style={styles.bannerSub}>
            Next: <Text style={styles.bannerSubBold}>{courseTitle}</Text>
            {classTime ? ` · ${classTime}` : ""}
            {room ? ` · ${room}` : ""}
          </Text>
        ) : (
          <Text style={styles.bannerSub}>No classes scheduled for today.</Text>
        )}

        <Text style={styles.bannerTap}>View full schedule →</Text>
      </LinearGradient>
    </Pressable>
  );
});

const getAttendanceStatus = (pct) => {
  if (pct < 75)
    return {
      label: "Critical",
      color: "#dc2626",
      bg: "#fef2f2",
      border: "#fecaca",
    };
  if (pct < 85)
    return {
      label: "Warning",
      color: "#d97706",
      bg: "#fffbeb",
      border: "#fde68a",
    };
  return null;
};

const AttendanceAlert = React.memo(function AttendanceAlert({ navigation, attendanceData }) {
  const atRisk = (attendanceData || [])
    .map((s) => ({
      ...s,
      name: s.course_title || s.course?.title || s.name || "Subject",
      attended: Number(s.present ?? s.attended ?? 0),
      total: Math.max(1, Number((s.total_lectures ?? s.total ?? 1) - (s.leave ?? 0))),
      pct: Math.round(
        s.attendance_percentage ??
          ((Number(s.present ?? s.attended ?? 0) /
            Math.max(1, Number(s.total_lectures ?? s.total ?? 1))) *
            100)
      ),
    }))
    .filter((s) => getAttendanceStatus(s.pct));

  if (atRisk.length === 0) return null;

  return (
    <View style={alertStyles.container}>
      <View style={alertStyles.hdr}>
        <Text style={alertStyles.hdrText}>ATTENDANCE ALERT (&lt;85%)</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Attendance")}
          style={alertStyles.hdrLink}
        >
          <Text style={alertStyles.hdrLinkText}>See all →</Text>
        </TouchableOpacity>
      </View>

      {atRisk.map((s, idx) => {
        const st = getAttendanceStatus(s.pct);
        const needed = Math.max(0, Math.ceil(0.75 * s.total - s.attended));

        return (
          <View key={`${s.name}-${idx}`} style={alertStyles.row}>
            <View style={[alertStyles.bar, { backgroundColor: st.color }]} />

            <View style={{ flex: 1 }}>
              <Text style={alertStyles.subName}>{s.name}</Text>
              <Text style={alertStyles.subMeta}>
                {s.attended}/{s.total} classes
                {needed > 0
                  ? ` · need ${needed} more for 75% threshold`
                  : " · on track"}
              </Text>

              <View style={alertStyles.track}>
                <View
                  style={[
                    alertStyles.fill,
                    {
                      width: `${Math.min(100, Math.max(0, s.pct))}%`,
                      backgroundColor: st.color,
                    },
                  ]}
                />
                <View style={alertStyles.marker} />
              </View>
            </View>

            <View style={alertStyles.right}>
              <Text style={[alertStyles.pct, { color: st.color }]}>
                {s.pct}%
              </Text>
              <View
                style={[
                  alertStyles.badge,
                  { backgroundColor: st.bg, borderColor: st.border },
                ]}
              >
                <Text style={[alertStyles.badgeText, { color: st.color }]}>
                  {st.label}
                </Text>
              </View>
            </View>
          </View>
        );
      })}

      <Text style={alertStyles.footnote}>
        Min. required attendance: 75% per subject for exam eligibility
      </Text>
    </View>
  );
});

const TasksSection = React.memo(function TasksSection({ navigation, tasks }) {
  return (
  <View style={taskStyles.wrap}>
    <View style={taskStyles.titleRow}>
      <Text style={taskStyles.sectionTitle}>Pending Tasks &amp; Assignments</Text>
      <TouchableOpacity onPress={() => navigation.navigate("Tasks")}>
        <Text style={taskStyles.seeAll}>See all →</Text>
      </TouchableOpacity>
    </View>

    {tasks.length === 0 ? (
      <View style={{ paddingVertical: 18, alignItems: "center" }}>
        <MaterialIcons name="done-all" size={24} color={COLORS.textTertiary} />
        <Text style={{ color: "#6b7280", marginTop: 4, fontSize: 13 }}>
          All caught up! No pending assignments.
        </Text>
      </View>
    ) : (
      tasks.slice(0, 3).map((task) => (
        <TouchableOpacity
          key={task.id}
          onPress={() => navigation.navigate("Tasks")}
          activeOpacity={0.8}
        >
          <View style={taskStyles.card}>
            <View
              style={[
                taskStyles.urgentDot,
                {
                  backgroundColor:
                    task.priority === "high" || task.priority === "critical"
                      ? "#ef4444"
                      : "#94a3b8",
                },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={taskStyles.taskTitle}>{task.title}</Text>
              <Text style={taskStyles.taskMeta}>
                {task.subject || task.course} · Due:{" "}
                {task.due ? new Date(task.due).toLocaleDateString() : "TBA"}
              </Text>
            </View>
            {(task.priority === "high" || task.priority === "critical") && (
              <View style={taskStyles.urgentBadge}>
                <Text style={taskStyles.urgentText}>Urgent</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      ))
    )}
  </View>
  );
});

const UpcomingSection = React.memo(function UpcomingSection({ navigation, events }) {
  return (
  <View style={eventStyles.wrap}>
    <View style={eventStyles.titleRow}>
      <Text style={eventStyles.sectionTitle}>Upcoming Events</Text>
      <TouchableOpacity onPress={() => navigation.navigate("Events")}>
        <Text style={eventStyles.seeAll}>See all →</Text>
      </TouchableOpacity>
    </View>

    {events.length === 0 ? (
      <View style={{ paddingVertical: 14, alignItems: "center" }}>
        <MaterialIcons name="event-busy" size={22} color={COLORS.textTertiary} />
        <Text style={{ color: "#6b7280", marginTop: 4, fontSize: 13 }}>
          No upcoming university events scheduled.
        </Text>
      </View>
    ) : (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10 }}
        style={eventStyles.cardContainer}
      >
        {events.map((ev) => (
          <TouchableOpacity
            key={ev.id}
            onPress={() => navigation.navigate("Events")}
            activeOpacity={0.85}
          >
            <View
              style={[
                eventStyles.card,
                { borderTopColor: ev.color || "#4f46e5" },
              ]}
            >
              <View
                style={[
                  eventStyles.iconCircle,
                  { backgroundColor: ev.bg || "#eef2ff" },
                ]}
              >
                <MaterialIcons
                  name={ev.icon || "event"}
                  size={18}
                  color={ev.color || "#4f46e5"}
                />
              </View>
              <Text style={eventStyles.evTitle} numberOfLines={1}>
                {ev.title}
              </Text>
              <Text style={eventStyles.evDate}>
                {ev.start_time
                  ? `${new Date(ev.start_time).toLocaleDateString()} · ${new Date(
                      ev.start_time
                    ).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : ev.date || "Upcoming"}
              </Text>
              <View style={eventStyles.evLocRow}>
                <MaterialIcons
                  name="place"
                  size={12}
                  color={COLORS.textTertiary}
                />
                <Text style={eventStyles.evLoc}>{ev.location || "Campus"}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    )}
  </View>
  );
});

const loadMappedHomeData = async () => {
  const [schRes, attRes, tskRes, evRes] = await Promise.all([
    getTodaySchedule().catch(() => []),
    getMyAttendance().catch(() => ({ courses: [] })),
    listMyAssignments().catch(() => []),
    listUpcomingEvents().catch(() => []),
  ]);

  return {
    scheduleData: { classes: schRes, classCount: schRes.length },
    attendanceData: attRes.courses || [],
    tasks: tskRes.filter((t) => t.status === "pending" || t.status === "overdue"),
    events: evRes,
  };
};

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const aiBrief = useAIBrief("home");
  const { user } = useUser();

  const [scheduleData, setScheduleData] = useState(null);
  const [attendanceData, setAttendanceData] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const reloadHomeData = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await loadMappedHomeData();
      setScheduleData(data.scheduleData);
      setAttendanceData(data.attendanceData);
      setTasks(data.tasks);
      setEvents(data.events);
    } catch (err) {
      console.error("Error loading home data:", err);
      setLoadError("Unable to load latest data from server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const data = await loadMappedHomeData();
        if (!active) return;
        setLoadError(null);
        setScheduleData(data.scheduleData);
        setAttendanceData(data.attendanceData);
        setTasks(data.tasks);
        setEvents(data.events);
      } catch (err) {
        console.error("Error loading home data:", err);
        if (active) {
          setLoadError("Unable to load latest data from server.");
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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    reloadHomeData();
    aiBrief.refresh?.();
  }, [reloadHomeData, aiBrief]);

  if (!user) return null;

  const rollNumber =
    user.registrationNumber ||
    user.roll_number ||
    user.student?.roll_number ||
    "";
  const semester =
    user.semester || user.student?.current_semester
      ? `Semester ${user.semester || user.student?.current_semester}`
      : "";
  const department =
    user.department || user.student?.department?.name || "";
  const cgpaDisplay =
    user.cgpa !== undefined && user.cgpa !== null
      ? `CGPA: ${Number(user.cgpa).toFixed(2)}`
      : "";

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Background />

      <Header title={user.name || "Student"} />

      {/* Student Meta Row */}
      <View style={styles.studentMetaRow}>
        {department ? (
          <View style={styles.studentMetaPill}>
            <Text style={styles.studentMetaText}>{department}</Text>
          </View>
        ) : null}

        {rollNumber ? (
          <View
            style={[
              styles.studentMetaPill,
              { backgroundColor: "#EFF6FF", borderColor: "#DBEAFE" },
            ]}
          >
            <Text style={[styles.studentMetaText, { color: "#1D4ED8" }]}>
              {rollNumber}
            </Text>
          </View>
        ) : null}

        {semester ? (
          <View
            style={[
              styles.studentMetaPill,
              { backgroundColor: "#EEF0FF", borderColor: "#DDE0F5" },
            ]}
          >
            <Text style={[styles.studentMetaText, { color: COLORS.primary }]}>
              {semester}
            </Text>
          </View>
        ) : null}

        {cgpaDisplay ? (
          <View
            style={[
              styles.studentMetaPill,
              { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" },
            ]}
          >
            <Text style={[styles.studentMetaText, { color: "#047857" }]}>
              {cgpaDisplay}
            </Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 35,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
      >
        {loadError && (
          <View
            style={{
              marginHorizontal: 16,
              marginVertical: 8,
              padding: 10,
              backgroundColor: "#fef2f2",
              borderRadius: 8,
              borderWidth: 1,
              borderColor: "#fecaca",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ color: "#dc2626", fontSize: 12, flex: 1 }}>
              {loadError}
            </Text>
            <TouchableOpacity onPress={reloadHomeData}>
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

        <View style={{ paddingHorizontal: 16, marginTop: 6 }}>
          <AIBriefCard
            data={aiBrief.data}
            loading={aiBrief.loading}
            error={aiBrief.error}
            onRetry={aiBrief.refresh}
          />
        </View>

        {loading ? (
          <View
            style={{
              paddingVertical: 40,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text
              style={{
                color: COLORS.textSecondary,
                marginTop: 10,
                fontSize: 13,
              }}
            >
              Loading dashboard...
            </Text>
          </View>
        ) : (
          <>
            <ClassesBanner navigation={navigation} scheduleData={scheduleData} />
            <AttendanceAlert
              navigation={navigation}
              attendanceData={attendanceData}
            />
            <UpcomingSection navigation={navigation} events={events} />
            <TasksSection navigation={navigation} tasks={tasks} />
          </>
        )}
      </ScrollView>
    </View>
  );
}
