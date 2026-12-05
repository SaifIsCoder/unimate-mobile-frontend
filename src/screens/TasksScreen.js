import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { COLORS } from "../theme";
import Header from "../components/layout/Header";
import { useNotifications } from "../context/NotificationContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Background from "../components/layout/Background";
import { AIBriefCard } from "../components/ui";
import { useAIBrief } from "../hooks/useAIBrief";
import { listMyAssignments } from "../services/taskService";
import { styles } from "./TasksScreen.styles";

const FILTERS = ["All", "Pending", "Submitted", "Graded", "Overdue"];

const STATUS_CFG = {
  pending: {
    bg: "#eff6ff",
    text: "#1d4ed8",
    label: "Pending",
    bar: "#3b82f6",
  },
  upcoming: {
    bg: "#eff6ff",
    text: "#1d4ed8",
    label: "Upcoming",
    bar: "#3b82f6",
  },
  submitted: {
    bg: "#f5f3ff",
    text: "#6d28d9",
    label: "Submitted",
    bar: "#8b5cf6",
  },
  graded: {
    bg: "#f0fdf4",
    text: "#15803d",
    label: "Graded",
    bar: "#22c55e",
  },
  done: {
    bg: "#f0fdf4",
    text: "#15803d",
    label: "Done",
    bar: "#22c55e",
  },
  overdue: {
    bg: "#fef2f2",
    text: "#dc2626",
    label: "Overdue",
    bar: "#dc2626",
  },
};

const CircularProgress = ({ progress, color }) => {
  const size = 40;
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = ((progress || 0) / 100) * circumference;

  return (
    <View style={styles.progressWrap}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e9e5ff"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text style={styles.progressText}>{progress}%</Text>
    </View>
  );
};

const FilterPills = React.memo(function FilterPills({ active, setActive }) {
  return (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.pillRow}
  >
    {FILTERS.map((filter) => (
      <TouchableOpacity
        key={filter}
        onPress={() => setActive(filter)}
        activeOpacity={0.75}
        style={[styles.pill, active === filter && styles.pillActive]}
      >
        <Text
          style={[styles.pillText, active === filter && styles.pillTextActive]}
        >
          {filter}
        </Text>
      </TouchableOpacity>
    ))}
  </ScrollView>
  );
});

const PriorityCard = React.memo(function PriorityCard({ task }) {
  return (
  <View style={styles.priorityCard}>
    <View style={styles.priorityTopRow}>
      <View style={[styles.priorityBadge, { backgroundColor: task.badgeBg }]}>
        <Text style={[styles.priorityBadgeText, { color: task.badgeText }]}>
          {String(task.priority).toUpperCase()}
        </Text>
      </View>
      <View style={styles.priorityDiffRow}>
        <MaterialIcons name="bolt" size={12} color="#464554" />
        <Text style={styles.priorityDiffText}>
          Difficulty: {task.difficulty || "Standard"}
        </Text>
      </View>
    </View>

    <Text style={styles.priorityTitle}>{task.title}</Text>
    <Text style={styles.prioritySubject}>{task.subject}</Text>

    <View style={styles.priorityFooter}>
      <View style={styles.priorityDueRow}>
        <MaterialIcons name="schedule" size={13} color={task.accentColor} />
        <Text style={styles.priorityDueText}>{task.due}</Text>
      </View>
      <CircularProgress progress={task.progress} color={task.progressColor} />
    </View>
  </View>
  );
});

const TaskCard = React.memo(function TaskCard({ item, hasUpdate }) {
  const statusKey = item.isGraded
    ? "graded"
    : item.status || (item.submittedAt ? "submitted" : "pending");
  const cfg = STATUS_CFG[statusKey] || STATUS_CFG.pending;

  return (
    <View style={[styles.taskCard, { borderLeftColor: cfg.bar }]}>
      {hasUpdate && <View style={styles.updateDot} />}

      <View style={styles.taskTopRow}>
        <Text style={styles.taskTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={[styles.taskBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.taskBadgeText, { color: cfg.text }]}>
            {cfg.label}
          </Text>
        </View>
      </View>

      <View style={styles.taskMetaRow}>
        <MaterialIcons name="description" size={14} color="#767586" />
        <Text style={styles.taskMeta}>{item.course}</Text>
      </View>

      <View style={styles.taskMetaRow}>
        <MaterialIcons name="calendar-month" size={14} color="#767586" />
        <Text style={styles.taskMeta}>Due: {item.due}</Text>
      </View>

      <View style={styles.taskFooter}>
        {item.isGraded ? (
          <View>
            <Text style={styles.taskGraded}>
              Grade / Marks:{" "}
              <Text style={styles.taskMarks}>
                {item.marks} / {item.maxMarks || 100}
              </Text>
            </Text>
            {item.feedback ? (
              <Text style={{ fontSize: 11, color: "#4B5563", marginTop: 2 }}>
                Feedback: {item.feedback}
              </Text>
            ) : null}
          </View>
        ) : item.submittedAt ? (
          <Text style={{ fontSize: 11, color: "#6D28D9", fontWeight: "600" }}>
            Submitted on {new Date(item.submittedAt).toLocaleDateString()}
          </Text>
        ) : item.status === "done" ? (
          <Text style={styles.taskDone}>Completed</Text>
        ) : item.status === "overdue" ? (
          <Text style={{ fontSize: 11, color: "#DC2626", fontWeight: "700" }}>
            Past Due Date
          </Text>
        ) : (
          <Text style={styles.taskPending}>Awaiting submission</Text>
        )}

        {item.progress !== undefined && (
          <Text style={{ fontSize: 11, color: "#6B7280" }}>
            Progress: {item.progress}%
          </Text>
        )}
      </View>
    </View>
  );
});

const loadMappedTasks = async () => {
  const res = await listMyAssignments();

  return (res || []).map((a) => {
    let accent = "#3b82f6";
    let badgeBg = "#eff6ff";
    let badgeText = "#1d4ed8";

    const priorityLower = String(a.priority || "").toLowerCase();
    if (priorityLower === "high" || priorityLower === "critical") {
      accent = "#dc2626";
      badgeBg = "#ffdad6";
      badgeText = "#93000a";
    } else if (priorityLower === "medium") {
      accent = "#6063ee";
      badgeBg = "#e5dcf4";
      badgeText = "#666073";
    }

    const dueFormatted = a.due
      ? new Date(a.due).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "No deadline";

    return {
      id: String(a.id),
      title: a.title,
      course: a.subject || "Course",
      subject: a.subject || "Course",
      due: dueFormatted,
      progress: Number(a.progress || 0),
      difficulty: a.difficulty,
      priority: a.priority || "Medium",
      status: a.status || "pending",
      isGraded: Boolean(a.isGraded || a.is_graded),
      marks: a.marks !== null && a.marks !== undefined ? a.marks : null,
      maxMarks: a.maxMarks || a.max_marks || 100,
      submittedAt: a.submittedAt || a.submitted_at,
      feedback: a.feedback,
      accentColor: accent,
      badgeBg,
      badgeText,
      progressColor: accent,
    };
  });
};

export default function TasksScreen() {
  const [activeFilter, setActiveFilter] = useState("All");
  const { hasUnreadForEntity } = useNotifications();
  const insets = useSafeAreaInsets();
  const aiBrief = useAIBrief("tasks");

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const mapped = await loadMappedTasks();
        if (!active) return;
        setErrorMsg(null);
        setAssignments(mapped);
      } catch (err) {
        console.error("Failed to load assignments:", err);
        if (active) {
          setErrorMsg("Unable to retrieve tasks from server.");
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const mapped = await loadMappedTasks();
      setAssignments(mapped);
    } catch (err) {
      console.error("Failed to load assignments:", err);
      setErrorMsg("Unable to retrieve tasks from server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    aiBrief.refresh?.();
  }, [aiBrief]);

  const filtered = useMemo(
    () =>
      assignments.filter((task) => {
        if (activeFilter === "All") return true;
        if (activeFilter === "Pending")
          return task.status === "pending" || task.status === "upcoming";
        if (activeFilter === "Submitted")
          return Boolean(task.submittedAt) || task.status === "submitted";
        if (activeFilter === "Graded") return task.isGraded;
        if (activeFilter === "Overdue") return task.status === "overdue";
        return task.status === activeFilter.toLowerCase();
      }),
    [assignments, activeFilter]
  );

  const priorityTasks = useMemo(
    () =>
      assignments.filter(
        (t) =>
          String(t.priority).toLowerCase() === "high" ||
          String(t.priority).toLowerCase() === "critical"
      ),
    [assignments]
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Background />
      <Header title="Assignments &amp; Tasks" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
      >
        <FilterPills active={activeFilter} setActive={setActiveFilter} />

        {errorMsg && (
          <View
            style={{
              marginHorizontal: 16,
              marginTop: 10,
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

        {activeFilter === "All" && (
          <View style={styles.briefWrap}>
            <AIBriefCard
              data={aiBrief.data}
              loading={aiBrief.loading}
              error={aiBrief.error}
              onRetry={aiBrief.refresh}
            />
          </View>
        )}

        {/* Priority Section for high/critical tasks when on All filter */}
        {activeFilter === "All" && priorityTasks.length > 0 && (
          <View style={styles.prioritySection}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="bolt" size={18} color="#D97706" />
              <Text style={styles.sectionTitle}>High Priority Items</Text>
            </View>
            <View style={styles.priorityGrid}>
              {priorityTasks.map((task) => (
                <PriorityCard key={`prio-${task.id}`} task={task} />
              ))}
            </View>
          </View>
        )}

        {/* Section title for assignment list */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingHorizontal: 16,
            marginTop: 20,
            marginBottom: 8,
          }}
        >
          <Text style={styles.sectionTitle}>
            {activeFilter === "All"
              ? "All Assignments"
              : `${activeFilter} Assignments`}
          </Text>
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: COLORS.textSecondary,
            }}
          >
            {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
          </Text>
        </View>

        {loading ? (
          <View style={{ paddingVertical: 40, alignItems: "center" }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{ color: COLORS.textSecondary, marginTop: 10 }}>
              Loading assignments...
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons
              name="celebration"
              size={36}
              color={COLORS.textTertiary}
            />
            <Text style={styles.emptyText}>
              {activeFilter === "All"
                ? "No assignments currently assigned."
                : `No ${activeFilter.toLowerCase()} assignments found.`}
            </Text>
          </View>
        ) : (
          <View style={{ paddingTop: 4 }}>
            {filtered.map((item) => (
              <TaskCard
                key={item.id}
                item={item}
                hasUpdate={hasUnreadForEntity?.("task", item.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
