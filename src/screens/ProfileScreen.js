// ─── PROFILE SCREEN ───────────────────────────────────────────────────────────
// Complete Student Master Profile connected to GET /api/v1/users/me and GET /api/v1/students/me

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUser } from "../context/UserContext";
import { BackButton } from "../components/common";
import { getMyStudentProfile, getMyUserProfile } from "../services/studentService";
import { styles } from "./ProfileScreen.styles";

// ── Info Row ──────────────────────────────────────────────────────────────────
const InfoRow = ({ label, value, highlight }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text
      style={[
        styles.infoVal,
        highlight && { color: COLORS.primary, fontWeight: "700" },
      ]}
    >
      {value || "N/A"}
    </Text>
  </View>
);

// ── Info Section ──────────────────────────────────────────────────────────────
const InfoSection = ({ title, rows }) => (
  <View style={styles.infoSection}>
    <Text style={styles.infoSectionTitle}>{title}</Text>
    {rows.map((row, i) => (
      <InfoRow
        key={i}
        label={row.label}
        value={row.value}
        highlight={row.highlight}
      />
    ))}
  </View>
);

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, setUser, logout } = useUser();

  const [studentDetails, setStudentDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchProfileData = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [uProfile, sProfile] = await Promise.all([
        getMyUserProfile().catch(() => null),
        getMyStudentProfile().catch(() => null),
      ]);

      if (uProfile) {
        setUser(uProfile);
      }
      if (sProfile) {
        setStudentDetails(sProfile);
      }
    } catch (err) {
      console.error("Failed to load profile details:", err);
      setErrorMsg("Failed to synchronize latest profile data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUser]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getMyUserProfile().catch(() => null),
      getMyStudentProfile().catch(() => null),
    ])
      .then(([uProfile, sProfile]) => {
        if (!active) return;
        if (uProfile) setUser(uProfile);
        if (sProfile) setStudentDetails(sProfile);
      })
      .catch((err) => {
        if (active) {
          console.error("Failed to load profile details:", err);
          setErrorMsg("Failed to synchronize latest profile data.");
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
  }, [setUser]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProfileData();
  };

  const handleLogout = () =>
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
        },
      },
    ]);

  if (!user && loading) {
    return (
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top,
            justifyContent: "center",
            alignItems: "center",
          },
        ]}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: 12, color: COLORS.textSecondary }}>
          Loading student profile...
        </Text>
      </View>
    );
  }

  // Combined attributes from user (users/me) and student profile (students/me)
  const rollNumber =
    studentDetails?.roll_number ||
    user?.registrationNumber ||
    user?.roll_number ||
    "N/A";
  const departmentName =
    studentDetails?.department_name ||
    studentDetails?.department?.name ||
    user?.department ||
    "N/A";
  const degreeProgram =
    studentDetails?.program ||
    user?.program ||
    "N/A";
  const batch = studentDetails?.batch || user?.batch || "N/A";
  const currentSemester =
    studentDetails?.current_semester ||
    user?.semester ||
    "N/A";
  const session = studentDetails?.session || user?.session || "N/A";
  const section = studentDetails?.section || user?.section || "N/A";

  const cgpaValue =
    user?.cgpa !== undefined && user?.cgpa !== null
      ? Number(user.cgpa).toFixed(2)
      : studentDetails?.cgpa
      ? Number(studentDetails.cgpa).toFixed(2)
      : "0.00";

  const attendanceValue =
    user?.averageAttendance !== undefined && user?.averageAttendance !== null
      ? `${user.averageAttendance}%`
      : studentDetails?.average_attendance
      ? `${studentDetails.average_attendance}%`
      : "0%";

  const creditHours =
    user?.creditsEnrolled ||
    studentDetails?.total_credit_hours ||
    studentDetails?.credits ||
    0;

  const academicStanding =
    Number(cgpaValue) >= 2.0 ? "Good Standing" : "Academic Probation";

  const email =
    user?.personal?.email ||
    user?.email ||
    studentDetails?.email ||
    "N/A";
  const phone =
    studentDetails?.phone ||
    user?.personal?.phone ||
    user?.phone ||
    "N/A";
  const address =
    studentDetails?.address ||
    user?.personal?.address ||
    user?.address ||
    "N/A";
  const gender = studentDetails?.gender || user?.gender || "N/A";
  const dob = studentDetails?.date_of_birth
    ? new Date(studentDetails.date_of_birth).toLocaleDateString()
    : user?.dob || "N/A";

  const guardianName =
    studentDetails?.father_name ||
    user?.guardian?.name ||
    user?.guardian?.fatherName ||
    "N/A";
  const guardianRelation =
    studentDetails?.guardian_relation ||
    user?.guardian?.relation ||
    "N/A";
  const guardianPhone =
    studentDetails?.guardian_phone ||
    user?.guardian?.phone ||
    "N/A";
  const emergencyPhone =
    studentDetails?.emergency_phone ||
    user?.guardian?.emergencyPhone ||
    user?.emergency_phone ||
    "N/A";

  const targetCgpa =
    studentDetails?.target_cgpa ||
    user?.targetCgpa ||
    "Not set";
  const studyIntensity =
    studentDetails?.study_intensity ||
    user?.studyIntensity ||
    "balanced";

  return (
    <View style={styles.root}>
      <BackButton
        variant="light"
        style={[styles.backBtn, { top: insets.top + 8 }]}
      />

      <ScrollView
        style={styles.screen}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 50, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Hero Section */}
        <LinearGradient
          colors={COLORS.gradientProfile}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroGradient, { paddingTop: insets.top + 20 }]}
        >
          <View style={styles.heroCircle} />

          <View style={styles.avatarWrap}>
            <LinearGradient
              colors={[COLORS.primary, "#9C6CF8"]}
              style={styles.profAvatar}
            >
              <Text style={styles.profAvatarText}>
                {(user?.name?.trim()?.charAt(0) || user?.email?.trim()?.charAt(0) || "U").toUpperCase()}
              </Text>
            </LinearGradient>
          </View>

          <Text style={styles.profName} numberOfLines={1} ellipsizeMode="tail">
            {user?.name || "Student"}
          </Text>
          <Text style={styles.profEmail}>{email}</Text>

          <View style={styles.profTags}>
            <View style={styles.profTag}>
              <Text style={styles.profTagText}>Roll #{rollNumber}</Text>
            </View>
            <View style={styles.profTag}>
              <Text style={styles.profTagText}>{departmentName}</Text>
            </View>
          </View>

          <View style={styles.heroCurve} />
        </LinearGradient>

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
            }}
          >
            <Text style={{ color: "#dc2626", fontSize: 12 }}>{errorMsg}</Text>
          </View>
        )}

        {/* Key Academic Metrics */}
        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <Text style={[styles.statNum, { color: COLORS.primary }]}>
              {cgpaValue}
            </Text>
            <Text style={styles.statLbl}>Cumulative GPA</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNum, { color: COLORS.green }]}>
              {attendanceValue}
            </Text>
            <Text style={styles.statLbl}>Avg Attendance</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNum, { color: "#2563EB" }]}>
              {creditHours}
            </Text>
            <Text style={styles.statLbl}>Credits Enrolled</Text>
          </View>
        </View>

        {/* University Academic Info */}
        <InfoSection
          title="University & Academic Information"
          rows={[
            { label: "Roll Number", value: rollNumber, highlight: true },
            { label: "Department", value: departmentName },
            { label: "Degree Program", value: degreeProgram },
            { label: "Batch", value: batch },
            { label: "Current Semester", value: `Semester ${currentSemester}` },
            { label: "Session", value: session },
            { label: "Section", value: section },
            {
              label: "Academic Standing",
              value: academicStanding,
              highlight: Number(cgpaValue) >= 2.0,
            },
          ]}
        />

        {/* Personal Details */}
        <InfoSection
          title="Personal Information"
          rows={[
            { label: "Full Name", value: user?.name || "Student" },
            { label: "Institutional Email", value: email, highlight: true },
            { label: "Phone Number", value: phone },
            { label: "Date of Birth", value: dob },
            { label: "Gender", value: gender },
            { label: "Residential Address", value: address },
          ]}
        />

        {/* Guardian & Emergency Info */}
        <InfoSection
          title="Guardian & Emergency Contacts"
          rows={[
            { label: "Guardian Name", value: guardianName },
            { label: "Relationship", value: guardianRelation },
            { label: "Guardian Contact", value: guardianPhone },
            {
              label: "Emergency Phone",
              value: emergencyPhone,
              highlight: true,
            },
          ]}
        />

        {/* Academic Preferences */}
        <InfoSection
          title="Academic Targets & AI Preferences"
          rows={[
            { label: "Target CGPA Goal", value: String(targetCgpa) },
            {
              label: "Study Intensity",
              value:
                typeof studyIntensity === "string"
                  ? studyIntensity.charAt(0).toUpperCase() +
                    studyIntensity.slice(1)
                  : "Balanced",
            },
          ]}
        />

        {/* Logout Button */}
        <LinearGradient
          colors={COLORS.gradientRed}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.logoutBtn}
        >
          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.85}
            style={styles.logoutTouchable}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}
