// ─── ATTENDANCE ALERT & HISTORY SCREEN ──────────────────────────────────────────────
// Full attendance breakdown per subject, 75% eligibility warning badge, and interactive session history.

import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, RADIUS } from "../theme";
import Header from "../components/layout/Header";
import Background from "../components/layout/Background";
import { FilterPill } from "../components/ui";
import {
  getMyAttendance,
  getMyAttendanceHistory,
} from "../services/attendanceService";
import { s } from "./AttendanceScreen.styles";

const STATUS_FILTERS = ["All", "Critical", "Warning", "Safe"];

const getAttendanceStatus = (pct) => {
  if (pct < 75)
    return {
      label: "Critical",
      text: "#DC2626",
      bg: "#FEE2E2",
      border: "#FECACA",
    };
  if (pct < 85)
    return {
      label: "Warning",
      text: "#D97706",
      bg: "#FEF3C7",
      border: "#FDE68A",
    };
  return {
    label: "Safe",
    text: "#059669",
    bg: "#D1FAE5",
    border: "#A7F3D0",
  };
};

const SubjectRow = React.memo(function SubjectRow({ subject, onSelect }) {
  const pct = Math.round(subject.pct);
  const st = getAttendanceStatus(pct);
  const needed = subject.classesNeeded || Math.max(0, Math.ceil(0.75 * subject.total - subject.attended));

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onSelect(subject)}
      style={s.row}
    >
      <View style={[s.bar, { backgroundColor: st.text }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.subName}>{subject.name}</Text>
        <Text style={s.subMeta}>
          {subject.code} · {subject.attended}/{subject.total} classes
          {needed > 0
            ? ` · need ${needed} more for 75% exam threshold`
            : subject.remainingAbsences !== undefined && subject.remainingAbsences !== null
            ? ` · ${subject.remainingAbsences} allowable absence(s) remaining`
            : " · on track"}
        </Text>

        <View style={s.track}>
          <View
            style={[
              s.fill,
              {
                width: `${Math.min(100, Math.max(0, pct))}%`,
                backgroundColor: st.text,
              },
            ]}
          />
          <View style={s.marker} />
        </View>
      </View>

      <View style={s.right}>
        <Text style={[s.pct, { color: st.text }]}>{pct}%</Text>
        <View
          style={[
            s.badge,
            { backgroundColor: st.bg, borderColor: st.border },
          ]}
        >
          <Text style={[s.badgeText, { color: st.text }]}>{st.label}</Text>
        </View>
        <Text style={{ fontSize: 9, color: COLORS.primary, marginTop: 2 }}>
          Tap for history →
        </Text>
      </View>
    </TouchableOpacity>
  );
});

const loadAttendanceRecords = async () => {
  const res = await getMyAttendance();
  const mapped = (res?.courses || []).map((c) => ({
    id: c.offering_id || c.course_code,
    offeringId: c.offering_id,
    name: c.course_title || "Course",
    code: c.course_code || "",
    attended: Number(c.present || 0),
    total: Math.max(1, Number(c.total_lectures || 1) - Number(c.leave || 0)),
    pct: Number(c.attendance_percentage || 0),
    classesNeeded: c.classes_needed_for_eligibility,
    remainingAbsences: c.remaining_allowable_absences,
    eligible: c.eligible_for_exam ?? (c.attendance_percentage >= 75),
  }));
  return { res, mapped };
};

export default function AttendanceScreen() {
  const insets = useSafeAreaInsets();
  const [statusFilter, setStatusFilter] = useState("All");

  const [summaryData, setSummaryData] = useState(null);
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // History modal state
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const { res, mapped } = await loadAttendanceRecords();
        if (!active) return;
        setErrorMsg(null);
        setSummaryData(res);
        setAttendanceData(mapped);
      } catch (err) {
        console.error("Failed to load attendance:", err);
        if (active) {
          setErrorMsg("Unable to retrieve attendance records from server.");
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
      const { res, mapped } = await loadAttendanceRecords();
      setSummaryData(res);
      setAttendanceData(mapped);
    } catch (err) {
      console.error("Failed to load attendance:", err);
      setErrorMsg("Unable to retrieve attendance records from server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenHistory = async (course) => {
    setSelectedCourse(course);
    setHistoryLoading(true);
    setHistoryError(null);
    setHistoryList([]);

    try {
      if (course.offeringId) {
        const history = await getMyAttendanceHistory(course.offeringId);
        setHistoryList(history);
      } else {
        setHistoryList([]);
      }
    } catch (err) {
      console.error("Failed to load attendance history:", err);
      setHistoryError("Unable to load session attendance logs.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const withStatus = useMemo(
    () =>
      attendanceData
        .map((subj) => ({
          ...subj,
          status: getAttendanceStatus(subj.pct).label,
        }))
        .sort((a, b) => a.pct - b.pct),
    [attendanceData]
  );

  const filtered = useMemo(
    () =>
      statusFilter === "All"
        ? withStatus
        : withStatus.filter((s) => s.status === statusFilter),
    [withStatus, statusFilter]
  );

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Background />
      <Header title="Attendance &amp; History" showBack />

      {/* Overview Stats Card */}
      {summaryData && (
        <View
          style={{
            marginHorizontal: 16,
            marginTop: 6,
            marginBottom: 8,
            backgroundColor: COLORS.card,
            borderRadius: RADIUS.lg,
            padding: 14,
            borderWidth: 1,
            borderColor: COLORS.border,
            elevation: 1,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: COLORS.textSecondary,
                  letterSpacing: 0.5,
                }}
              >
                OVERALL ATTENDANCE
              </Text>
              <Text
                style={{
                  fontSize: 22,
                  fontWeight: "800",
                  color:
                    (summaryData.averageAttendance || 0) >= 75
                      ? COLORS.primary
                      : "#DC2626",
                }}
              >
                {summaryData.averageAttendance !== undefined
                  ? `${summaryData.averageAttendance}%`
                  : "0%"}
              </Text>
            </View>

            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 99,
                backgroundColor:
                  summaryData.eligible_for_exam !== false
                    ? "#D1FAE5"
                    : "#FEE2E2",
                borderWidth: 1,
                borderColor:
                  summaryData.eligible_for_exam !== false
                    ? "#A7F3D0"
                    : "#FECACA",
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    summaryData.eligible_for_exam !== false
                      ? "#059669"
                      : "#DC2626",
                }}
              >
                {summaryData.eligible_for_exam !== false
                  ? "✓ Exam Eligible (≥75%)"
                  : "⚠ At Risk (<75%)"}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: COLORS.border,
            }}
          >
            <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>
              Lectures: <Text style={{ fontWeight: "700", color: COLORS.textPrimary }}>{summaryData.total_lectures || 0}</Text>
            </Text>
            <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>
              Present: <Text style={{ fontWeight: "700", color: "#059669" }}>{summaryData.total_present || 0}</Text>
            </Text>
            <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>
              Absent: <Text style={{ fontWeight: "700", color: "#DC2626" }}>{summaryData.total_absent || 0}</Text>
            </Text>
            <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>
              Leaves: <Text style={{ fontWeight: "700", color: "#D97706" }}>{summaryData.total_leaves || 0}</Text>
            </Text>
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

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterBar}
        style={s.filterScroll}
      >
        {STATUS_FILTERS.map((f) => (
          <FilterPill
            key={f}
            label={f}
            active={statusFilter === f}
            onPress={() => setStatusFilter(f)}
          />
        ))}
      </ScrollView>

      {loading ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ color: COLORS.textSecondary, marginTop: 10 }}>
            Loading attendance records...
          </Text>
        </View>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <SubjectRow subject={item} onSelect={handleOpenHistory} />
          )}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
            />
          }
          contentContainerStyle={
            filtered.length === 0
              ? { flex: 1, justifyContent: "center", alignItems: "center" }
              : s.listContent
          }
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <MaterialIcons
                name="fact-check"
                size={36}
                color={COLORS.textTertiary}
              />
              <Text style={s.emptyTitle}>No subjects found</Text>
              <Text style={s.emptySub}>
                {statusFilter === "All"
                  ? "No course attendance recorded yet."
                  : `No subjects matching the "${statusFilter}" filter.`}
              </Text>
            </View>
          }
          ListFooterComponent={
            filtered.length > 0 ? (
              <Text style={s.footnote}>
                Min. required attendance: 75% per subject for university exam eligibility
              </Text>
            ) : null
          }
        />
      )}

      {/* Attendance History Modal */}
      <Modal
        visible={Boolean(selectedCourse)}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedCourse(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: COLORS.white,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              maxHeight: "80%",
              paddingTop: 16,
              paddingHorizontal: 16,
              paddingBottom: insets.bottom + 16,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingBottom: 12,
                borderBottomWidth: 1,
                borderBottomColor: "#E5E7EB",
              }}
            >
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "800",
                    color: COLORS.textPrimary,
                  }}
                  numberOfLines={1}
                >
                  {selectedCourse?.name}
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                  {selectedCourse?.code} · Attendance History Logs
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setSelectedCourse(null)}
                style={{
                  padding: 6,
                  borderRadius: 99,
                  backgroundColor: "#F3F4F6",
                }}
              >
                <MaterialIcons name="close" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {historyLoading ? (
              <View style={{ paddingVertical: 40, alignItems: "center" }}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={{ marginTop: 8, color: COLORS.textSecondary }}>
                  Fetching session history...
                </Text>
              </View>
            ) : historyError ? (
              <View style={{ paddingVertical: 30, alignItems: "center" }}>
                <Text style={{ color: "#DC2626", fontSize: 13 }}>
                  {historyError}
                </Text>
              </View>
            ) : historyList.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: "center" }}>
                <MaterialIcons
                  name="history"
                  size={36}
                  color={COLORS.textTertiary}
                />
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: COLORS.textPrimary,
                    marginTop: 8,
                  }}
                >
                  No Session Logs Yet
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                  Class attendance sessions will appear here once marked by instructor.
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ marginTop: 10 }}
              >
                {historyList.map((rec, idx) => {
                  const status = (rec.status || "present").toLowerCase();
                  const isPresent = status === "present";
                  const isAbsent = status === "absent";
                  const isLeave = status === "leave";

                  const tagBg = isPresent
                    ? "#D1FAE5"
                    : isAbsent
                    ? "#FEE2E2"
                    : isLeave
                    ? "#FEF3C7"
                    : "#EFF6FF";
                  const tagColor = isPresent
                    ? "#059669"
                    : isAbsent
                    ? "#DC2626"
                    : isLeave
                    ? "#D97706"
                    : "#2563EB";

                  const sessionDate = rec.date
                    ? new Date(rec.date).toLocaleDateString(undefined, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : `Session #${idx + 1}`;

                  return (
                    <View
                      key={`${rec.id || idx}`}
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: "#F3F4F6",
                      }}
                    >
                      <View>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "700",
                            color: COLORS.textPrimary,
                          }}
                        >
                          {sessionDate}
                        </Text>
                        <Text
                          style={{
                            fontSize: 11,
                            color: COLORS.textSecondary,
                            marginTop: 2,
                          }}
                        >
                          {rec.topic ? `Topic: ${rec.topic}` : `Lecture Session ${idx + 1}`}
                        </Text>
                      </View>

                      <View
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 99,
                          backgroundColor: tagBg,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: tagColor,
                            textTransform: "capitalize",
                          }}
                        >
                          {status}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
