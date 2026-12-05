import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Animated,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { COLORS } from "../theme";
import Header from "../components/layout/Header";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import Background from "../components/layout/Background";
import { AIBriefCard } from "../components/ui";
import { useAIBrief } from "../hooks/useAIBrief";
import { getMySchedule, getWeeklySchedule } from "../services/academicService";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { styles, stripStyles, cardStyles } from "./ScheduleScreen.styles";

// ─── CLASS STATUS CONFIG ──────────────────────────────────────────────────────
const CLASS_STATUS = {
  now: {
    label: "NOW",
    icon: "play-circle-filled",
    color: COLORS.primary,
    bg: COLORS.primary3 || "#EEF0FF",
  },
  next: {
    label: "NEXT",
    icon: "schedule",
    color: COLORS.textSecondary,
    bg: "#F3F4F6",
  },
  upcoming: {
    label: "UPCOMING",
    icon: "schedule",
    color: COLORS.textSecondary,
    bg: "#F3F4F6",
  },
  cancelled: {
    label: "CANCELLED",
    icon: "cancel",
    color: "#DC2626",
    bg: "#FEE2E2",
  },
  rescheduled: {
    label: "RESCHEDULED",
    icon: "edit-calendar",
    color: "#D97706",
    bg: "#FEF3C7",
  },
  done: {
    label: "DONE",
    icon: "check-circle",
    color: "#059669",
    bg: "#D1FAE5",
  },
};

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// ─────────────────────────────────────────────────────────────────────────────
// ANIMATED PRESS WRAPPER
// ─────────────────────────────────────────────────────────────────────────────
const Pressable = ({ onPress, style, children }) => {
  const [scale] = useState(() => new Animated.Value(1));
  const press = () => {
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.97,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 110,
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

// ─────────────────────────────────────────────────────────────────────────────
// DATE STRIP — month nav + scrollable day chips (Monday - Sunday)
// ─────────────────────────────────────────────────────────────────────────────
const DateStrip = React.memo(function DateStrip({
  selectedDay,
  setSelectedDay,
  month,
  onPrevMonth,
  onNextMonth,
  weekDays,
}) {
  return (
  <View style={stripStyles.container}>
    {/* Month navigation */}
    <View style={stripStyles.monthRow}>
      <TouchableOpacity style={stripStyles.chevronBtn} onPress={onPrevMonth}>
        <MaterialIcons name="chevron-left" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>
      <Text style={stripStyles.monthLabel}>{month}</Text>
      <TouchableOpacity style={stripStyles.chevronBtn} onPress={onNextMonth}>
        <MaterialIcons name="chevron-right" size={22} color={COLORS.textPrimary} />
      </TouchableOpacity>
    </View>

    {/* Day chips */}
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={stripStyles.chipRow}
    >
      {weekDays.map((day, i) => {
        const isActive = selectedDay === i;
        const dayName = day.name.toUpperCase();
        const isWeekend = dayName === "SAT" || dayName === "SUN";
        return (
          <TouchableOpacity
            key={i}
            onPress={() => setSelectedDay(i)}
            activeOpacity={0.75}
            style={[
              stripStyles.chip,
              isActive && stripStyles.chipActive,
              isWeekend && !isActive && stripStyles.chipWeekend,
            ]}
          >
            <Text
              style={[
                stripStyles.chipDay,
                isActive && stripStyles.chipTextActive,
              ]}
            >
              {day.name}
            </Text>
            <Text
              style={[
                stripStyles.chipNum,
                isActive && stripStyles.chipTextActive,
              ]}
            >
              {day.num}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// CLASS CARD
// ─────────────────────────────────────────────────────────────────────────────
const ClassCard = React.memo(function ClassCard({ item, index, total }) {
  const cfg = CLASS_STATUS[item.status] || CLASS_STATUS.next;

  const isNow = item.status === "now";
  const isCancelled = item.status === "cancelled";
  const isRescheduled = item.status === "rescheduled";
  const isDone = item.status === "done";

  const dotColor =
    isNow || isCancelled || isRescheduled ? cfg.color : "#d1d5db";

  return (
    <View style={cardStyles.wrapper}>
      {index < total - 1 && <View style={cardStyles.timelineLine} />}
      <View style={[cardStyles.timelineDot, { backgroundColor: dotColor }]} />

      <Pressable
        style={[
          cardStyles.card,
          isNow && { borderColor: cfg.color, borderWidth: 1.5 },
          isCancelled && cardStyles.cardCancelled,
          isDone && cardStyles.cardDone,
        ]}
      >
        <View style={cardStyles.body}>
          {/* Top row: name + time */}
          <View style={cardStyles.topRow}>
            <View style={{ flex: 1 }}>
              <View style={[cardStyles.statusPill, { backgroundColor: cfg.bg }]}>
                <MaterialIcons name={cfg.icon} size={12} color={cfg.color} />
                <Text style={[cardStyles.statusText, { color: cfg.color }]}>
                  {cfg.label}
                </Text>
              </View>
              <Text
                style={[
                  cardStyles.className,
                  isCancelled && cardStyles.strikeText,
                ]}
              >
                {item.name}
              </Text>
              <Text style={cardStyles.classCode}>{item.code}</Text>
            </View>
            <Text
              style={[
                cardStyles.time,
                (isCancelled || isRescheduled) && cardStyles.strikeText,
              ]}
            >
              {item.time}
            </Text>
          </View>

          {/* Meta row */}
          {!isCancelled && (
            <View style={cardStyles.metaRow}>
              <View style={cardStyles.metaItem}>
                <MaterialIcons
                  name="meeting-room"
                  size={14}
                  color={COLORS.textSecondary}
                />
                <Text style={cardStyles.metaMeta}>{item.room}</Text>
              </View>
              {item.teacher ? (
                <View style={cardStyles.metaItem}>
                  <MaterialIcons
                    name="person-outline"
                    size={14}
                    color={COLORS.textSecondary}
                  />
                  <Text style={cardStyles.metaMeta}>{item.teacher}</Text>
                </View>
              ) : null}
            </View>
          )}

          {/* Status note */}
          {(isCancelled || isRescheduled) && item.statusNote ? (
            <View style={[cardStyles.noteRow, { backgroundColor: cfg.bg }]}>
              <MaterialIcons name={cfg.icon} size={14} color={cfg.color} />
              <Text style={[cardStyles.noteText, { color: cfg.color }]}>
                {item.statusNote}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────
const EmptyState = ({ message = "No classes today" }) => (
  <View style={styles.emptyWrap}>
    <MaterialIcons name="event-busy" size={36} color={COLORS.textTertiary} />
    <Text style={styles.emptyTitle}>{message}</Text>
    <Text style={styles.emptySub}>
      Enjoy your free time, study, or plan ahead!
    </Text>
  </View>
);

// ─────────────────────────────────────────────────────────────────────────────
// FORMAT TIME HELPER
// ─────────────────────────────────────────────────────────────────────────────
const formatScheduleTime = (timeStr) => {
  if (!timeStr) return "";
  if (timeStr.includes("T")) {
    return timeStr.split("T")[1].substring(0, 5);
  }
  return timeStr.substring(0, 5);
};

const loadScheduleForDate = async (date) => {
  const dateString = format(date, "yyyy-MM-dd");
  const res = await getMySchedule({ date: dateString });
  const scheduleList = Array.isArray(res) ? res : res?.days ? [] : [];

  return scheduleList.map((sch) => {
    const start = formatScheduleTime(sch.startTime || sch.start_time);
    const end = formatScheduleTime(sch.endTime || sch.end_time);

    let status = "next";
    if (sch.status === "cancelled" || sch.isCancelled) status = "cancelled";
    else if (sch.status === "rescheduled" || sch.isRescheduled)
      status = "rescheduled";
    else if (sch.status === "completed" || sch.status === "done")
      status = "done";

    return {
      id: sch.id || sch.schedule_id,
      time: start && end ? `${start} - ${end}` : start || "TBA",
      name:
        sch.courseName ||
        sch.course_title ||
        sch.offering?.course?.title ||
        "Course",
      code:
        sch.courseCode ||
        sch.course_code ||
        sch.offering?.course?.code ||
        "",
      room: sch.rescheduledRoom || sch.room || "TBA",
      teacher:
        sch.teacher_name ||
        sch.teacher_email ||
        sch.offering?.teacher?.name ||
        "",
      status,
      statusNote: sch.status_reason || (sch.isCancelled ? "Class Cancelled" : ""),
    };
  });
};

const loadWeeklyOverview = async () => {
  const res = await getWeeklySchedule();
  return res?.days || {};
};

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const aiBrief = useAIBrief("schedule");

  const [currentWeekStart, setCurrentWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 }) // Monday
  );
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState("day"); // 'day' | 'weekly'

  const [classes, setClasses] = useState([]);
  const [weeklyOverview, setWeeklyOverview] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (viewMode === "day") {
        try {
          const mappedClasses = await loadScheduleForDate(selectedDate);
          if (!active) return;
          setError(null);
          setClasses(mappedClasses);
        } catch (err) {
          console.error("Failed to load schedule:", err);
          if (active) {
            setError("Unable to load timetable from server.");
            setClasses([]);
          }
        } finally {
          if (active) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      } else {
        try {
          const days = await loadWeeklyOverview();
          if (!active) return;
          setError(null);
          setWeeklyOverview(days);
        } catch (err) {
          console.error("Failed to load weekly schedule:", err);
          if (active) {
            setError("Unable to load weekly timetable.");
          }
        } finally {
          if (active) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [viewMode, selectedDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    setError(null);
    if (viewMode === "day") {
      try {
        const mappedClasses = await loadScheduleForDate(selectedDate);
        setClasses(mappedClasses);
      } catch (err) {
        console.error("Failed to load schedule:", err);
        setError("Unable to load timetable from server.");
        setClasses([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    } else {
      try {
        const days = await loadWeeklyOverview();
        setWeeklyOverview(days);
      } catch (err) {
        console.error("Failed to load weekly schedule:", err);
        setError("Unable to load weekly timetable.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    }
    aiBrief.refresh?.();
  };

  const handleSelectViewMode = useCallback((mode) => {
    setViewMode((prev) => {
      if (prev === mode) return prev;
      setLoading(true);
      setError(null);
      return mode;
    });
  }, []);

  const handleSelectDate = useCallback((date) => {
    setLoading(true);
    setError(null);
    setSelectedDate(date);
  }, []);

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => {
        const d = addDays(currentWeekStart, i);
        return {
          date: d,
          name: format(d, "EEE"),
          num: format(d, "d"),
        };
      }),
    [currentWeekStart]
  );

  const selectedDayIndex = useMemo(
    () => weekDays.findIndex((d) => isSameDay(d.date, selectedDate)),
    [weekDays, selectedDate]
  );

  const handlePrevWeek = useCallback(
    () => setCurrentWeekStart((prev) => addDays(prev, -7)),
    []
  );
  const handleNextWeek = useCallback(
    () => setCurrentWeekStart((prev) => addDays(prev, 7)),
    []
  );

  const monthLabel = useMemo(
    () => format(currentWeekStart, "MMMM yyyy"),
    [currentWeekStart]
  );
  const cancelledCount = useMemo(
    () => classes.filter((c) => c.status === "cancelled").length,
    [classes]
  );
  const activeCount = classes.length - cancelledCount;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Background />

      <Header title="Weekly Timetable" />

      {/* View Mode Toggle: Day View vs Weekly Timetable */}
      <View
        style={{
          flexDirection: "row",
          marginHorizontal: 16,
          marginTop: 6,
          marginBottom: 10,
          backgroundColor: "#E5E7EB",
          borderRadius: 12,
          padding: 3,
        }}
      >
        <TouchableOpacity
          onPress={() => handleSelectViewMode("day")}
          style={{
            flex: 1,
            paddingVertical: 7,
            borderRadius: 9,
            alignItems: "center",
            backgroundColor: viewMode === "day" ? COLORS.white : "transparent",
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: viewMode === "day" ? COLORS.primary : COLORS.textSecondary,
            }}
          >
            Day View
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleSelectViewMode("weekly")}
          style={{
            flex: 1,
            paddingVertical: 7,
            borderRadius: 9,
            alignItems: "center",
            backgroundColor: viewMode === "weekly" ? COLORS.white : "transparent",
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: viewMode === "weekly" ? COLORS.primary : COLORS.textSecondary,
            }}
          >
            Full Week (Mon - Sun)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Date Strip for Day View */}
      {viewMode === "day" && (
        <DateStrip
          selectedDay={selectedDayIndex >= 0 ? selectedDayIndex : -1}
          setSelectedDay={(i) => handleSelectDate(weekDays[i].date)}
          month={monthLabel}
          onPrevMonth={handlePrevWeek}
          onNextMonth={handleNextWeek}
          weekDays={weekDays}
        />
      )}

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
        <View style={{ paddingHorizontal: 16, marginTop: 6 }}>
          <AIBriefCard
            data={aiBrief.data}
            loading={aiBrief.loading}
            error={aiBrief.error}
            onRetry={aiBrief.refresh}
          />
        </View>

        {error && (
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
              {error}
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
              Loading class schedule...
            </Text>
          </View>
        ) : viewMode === "day" ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>
                {format(selectedDate, "EEEE, MMMM d").toUpperCase()}
              </Text>
              <Text style={styles.sectionCount}>
                {activeCount} CLASSES
                {cancelledCount > 0 ? ` · ${cancelledCount} CANCELLED` : ""}
              </Text>
            </View>

            {classes.length === 0 ? (
              <EmptyState message={`No classes on ${format(selectedDate, "EEEE")}`} />
            ) : (
              <View style={{ paddingHorizontal: 16, marginTop: 4 }}>
                {classes.map((item, index) => (
                  <ClassCard
                    key={`${item.id}-${index}`}
                    item={item}
                    index={index}
                    total={classes.length}
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          /* Weekly Overview View */
          <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
            {DAYS_OF_WEEK.map((dayName) => {
              const dayClasses = weeklyOverview[dayName] || [];
              return (
                <View key={dayName} style={{ marginBottom: 18 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingBottom: 6,
                      borderBottomWidth: 1,
                      borderBottomColor: "#E5E7EB",
                      marginBottom: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "800",
                        color: COLORS.primary,
                      }}
                    >
                      {dayName}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: COLORS.textSecondary,
                      }}
                    >
                      {dayClasses.length}{" "}
                      {dayClasses.length === 1 ? "Class" : "Classes"}
                    </Text>
                  </View>

                  {dayClasses.length === 0 ? (
                    <Text
                      style={{
                        color: "#9CA3AF",
                        fontSize: 12,
                        fontStyle: "italic",
                        marginLeft: 4,
                      }}
                    >
                      No recurring classes
                    </Text>
                  ) : (
                    dayClasses.map((item, idx) => (
                      <View
                        key={`${item.schedule_id}-${idx}`}
                        style={{
                          backgroundColor: COLORS.white,
                          borderRadius: 12,
                          padding: 12,
                          marginBottom: 8,
                          borderLeftWidth: 4,
                          borderLeftColor: COLORS.primary,
                          elevation: 1,
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.05,
                          shadowRadius: 2,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontWeight: "700",
                              color: COLORS.textPrimary,
                              flex: 1,
                            }}
                          >
                            {item.course_title || "Course"}
                          </Text>
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "700",
                              color: COLORS.primary,
                            }}
                          >
                            {formatScheduleTime(item.start_time)} -{" "}
                            {formatScheduleTime(item.end_time)}
                          </Text>
                        </View>
                        <View
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                            marginTop: 6,
                          }}
                        >
                          <Text
                            style={{ fontSize: 12, color: COLORS.textSecondary }}
                          >
                            {item.course_code || ""}{item.section ? ` · Sec ${item.section}` : ""}
                          </Text>
                          <Text
                            style={{ fontSize: 12, color: COLORS.textSecondary }}
                          >
                            Room {item.room || "TBA"}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
