import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";

// ── Import shared components ────────────────
import Header from "../../components/layout/Header";
import Background from "../../components/layout/Background";
import { useUser } from "../../context/UserContext";
import { getMyGradesSummary, updateGpaGoals } from "../../services/gradeService";
import { getGradeProjection } from "../../services/aiService";
import { s, C } from "./SetGPAGoalScreen.styles";

// ── SUMMARY CARD ──────────────────────────────────────────
const SummaryCard = ({ label, value, unit }) => (
  <View style={s.summaryCard}>
    <Text style={s.summaryLabel}>{label}</Text>
    <View style={s.summaryValueRow}>
      <Text style={s.summaryValue}>{value}</Text>
      <Text style={s.summaryUnit}>{unit}</Text>
    </View>
  </View>
);

// ── CGPA SLIDER SECTION ───────────────────────────────────
const TargetSlider = ({ cgpa, currentCgpa, onValueChange }) => {
  const isHighTarget = cgpa > 3.8;
  const pillBg = isHighTarget ? C.errorContainer : C.primaryFixed;
  const pillTextColor = isHighTarget ? C.error : C.primary;

  const percent = ((cgpa - 3.0) / (4.0 - 3.0)) * 100;

  return (
    <View style={s.sliderSection}>
      <View style={s.sliderHeader}>
        <Text style={s.sliderTitle}>Target CGPA Goal</Text>
        <View style={[s.cgpaPill, { backgroundColor: pillBg }]}>
          <Text style={[s.cgpaPillText, { color: pillTextColor }]}>
            {cgpa.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={s.sliderTrackWrapper}>
        <View style={s.trackBg} />
        <View style={[s.trackFill, { width: `${percent}%` }]} />
        <Slider
          style={s.slider}
          minimumValue={3.0}
          maximumValue={4.0}
          step={0.01}
          value={cgpa}
          onValueChange={onValueChange}
          minimumTrackTintColor="transparent"
          maximumTrackTintColor="transparent"
          thumbTintColor={C.primary}
        />
      </View>

      <View style={s.sliderLabels}>
        <Text style={s.sliderLabelText}>3.0</Text>
        <Text style={s.sliderLabelText}>{currentCgpa} (Current)</Text>
        <Text style={s.sliderLabelText}>4.0</Text>
      </View>
    </View>
  );
};

// ── AI ANALYSIS PANEL ─────────────────────────────────────
const AiAnalysisPanel = ({
  targetCgpa,
  currentCgpa,
  remainingCredits,
  projection,
  loading,
}) => {
  const requiredGpa =
    projection?.requiredGpa !== undefined
      ? Number(projection.requiredGpa).toFixed(2)
      : Math.min(4.0, Math.max(0, 3.5 + (targetCgpa - 3.25) * 1.1)).toFixed(2);
  const pctHigher =
    projection?.percentageHigherThanHistory !== undefined
      ? projection.percentageHigherThanHistory
      : Math.round(
          ((targetCgpa - Number(currentCgpa || 3.0)) /
            (Number(currentCgpa || 3.0) || 1)) *
            100,
        );
  const advice = projection?.strategicAdvice;

  return (
    <View style={s.aiPanel}>
      <View style={s.aiWatermark}>
        <MaterialIcons name="psychology" size={48} color={C.secondary} />
      </View>

      <View style={s.aiTitleRow}>
        <MaterialIcons name="auto-awesome" size={18} color={C.secondary} />
        <Text style={s.aiTitle}>Lumina Analysis</Text>
        {loading && (
          <ActivityIndicator
            size="small"
            color={C.secondary}
            style={{ marginLeft: 8 }}
          />
        )}
      </View>

      <View style={s.requiredBadge}>
        <Text style={s.requiredBadgeText}>REQUIRED GPA: {requiredGpa}</Text>
      </View>

      <Text style={s.aiBody}>
        {advice ? (
          advice
        ) : (
          `To reach your target of ${targetCgpa.toFixed(2)} with ${remainingCredits} credits remaining, you need to maintain a semester average of ${requiredGpa}. This is ${pctHigher}% higher than your historical average.`
        )}
      </Text>

      <View style={s.sourceChip}>
        <Text style={s.sourceChipText}>
          Source: Academic Projection Engine 2.4
        </Text>
      </View>
    </View>
  );
};

// ── INTENSITY BUTTONS ─────────────────────────────────────
const INTENSITY_OPTIONS = [
  { key: "balanced", icon: "balance", label: "Balanced" },
  { key: "high", icon: "trending-up", label: "High" },
  { key: "aggressive", icon: "bolt", label: "Aggressive" },
];

const IntensitySelector = ({ selected, onSelect }) => (
  <View style={s.intensitySection}>
    <Text style={s.intensityLabel}>STUDY INTENSITY LEVEL</Text>
    <View style={s.intensityRow}>
      {INTENSITY_OPTIONS.map((opt) => {
        const isActive = selected === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            style={[s.intensityBtn, isActive && s.intensityBtnActive]}
            onPress={() => onSelect(opt.key)}
            activeOpacity={0.75}
          >
            <MaterialIcons
              name={opt.icon}
              size={22}
              color={isActive ? C.primary : C.onSurfaceVariant}
            />
            <Text
              style={[s.intensityBtnLabel, isActive && { color: C.primary }]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

// ── APPLY BUTTON ──────────────────────────────────────────
const ApplyButton = ({ onPress, saving }) => (
  <View style={s.applyWrapper}>
    <Pressable
      style={({ pressed }) => [
        s.applyBtn,
        pressed && { transform: [{ scale: 0.95 }] },
        saving && { opacity: 0.7 },
      ]}
      onPress={onPress}
      disabled={saving}
    >
      {saving ? (
        <ActivityIndicator color={C.onPrimary} size="small" />
      ) : (
        <>
          <Text style={s.applyBtnText}>Apply Goal Configuration</Text>
          <MaterialIcons name="check-circle" size={20} color={C.onPrimary} />
        </>
      )}
    </Pressable>
    <Text style={s.applyHint}>
      Your course schedules and study tasks will be recalibrated.
    </Text>
  </View>
);

// ── MAIN SCREEN ───────────────────────────────────────────
export default function CgpaGoalScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useUser();
  const [cgpa, setCgpa] = useState(
    user?.targetCgpa ? Number(user.targetCgpa) : 3.5,
  );
  const [intensity, setIntensity] = useState(
    user?.studyIntensity || "balanced",
  );
  const [summary, setSummary] = useState(null);
  const [saving, setSaving] = useState(false);
  const [projection, setProjection] = useState(null);
  const [projLoading, setProjLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    getMyGradesSummary()
      .then((res) => {
        if (!mounted || !res) return;
        setSummary(res);
        if (res.gpaGoal) setCgpa(Number(res.gpaGoal));
        if (res.studyIntensity) setIntensity(res.studyIntensity);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Live projection from POST /api/v1/ai/grades/projection
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setProjLoading(true);
      getGradeProjection({ targetCgpa: cgpa, studyIntensity: intensity })
        .then((res) => {
          if (active && res) setProjection(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setProjLoading(false);
        });
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cgpa, intensity]);

  const handleSlider = useCallback((val) => {
    setCgpa(parseFloat(val.toFixed(2)));
  }, []);

  const handleApply = async () => {
    try {
      setSaving(true);
      await updateGpaGoals({
        target_cgpa: cgpa,
        study_intensity: intensity,
      });
      if (user && updateUser) {
        updateUser({
          ...user,
          targetCgpa: cgpa,
          studyIntensity: intensity,
        });
      }
      Alert.alert(
        "Goal Saved",
        "Your target CGPA and study intensity have been successfully updated.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    } catch (err) {
      Alert.alert("Error", err?.message || "Failed to save GPA goal.");
    } finally {
      setSaving(false);
    }
  };

  const currentCgpa =
    user?.cgpa !== undefined && user?.cgpa !== null
      ? Number(user.cgpa).toFixed(2)
      : summary?.cgpa
      ? Number(summary.cgpa).toFixed(2)
      : "0.00";
  const totalDegreeCredits =
    user?.totalDegreeCredits || summary?.totalDegreeCredits || 134;
  const completedCredits =
    summary?.totalCredits ||
    user?.creditsCompleted ||
    user?.creditsEnrolled ||
    0;
  const remainingCredits = Math.max(0, totalDegreeCredits - completedCredits);

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Background />

      <Header title="Set Your Goal" showBack />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[
          s.scrollContent,
          { paddingBottom: 30 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Summary Cards */}
        <View style={s.summaryRow}>
          <SummaryCard label="CURRENT CGPA" value={currentCgpa} unit="/ 4.0" />
          <SummaryCard
            label="REMAINING CREDITS"
            value={String(remainingCredits)}
            unit="Hrs"
          />
        </View>

        {/* 2. Target Slider */}
        <TargetSlider
          cgpa={cgpa}
          currentCgpa={currentCgpa}
          onValueChange={handleSlider}
        />

        {/* 3. AI Analysis */}
        <AiAnalysisPanel
          targetCgpa={cgpa}
          currentCgpa={currentCgpa}
          remainingCredits={remainingCredits}
          projection={projection}
          loading={projLoading}
        />

        {/* 4. Intensity */}
        <IntensitySelector selected={intensity} onSelect={setIntensity} />

        {/* 5. Apply */}
        <ApplyButton onPress={handleApply} saving={saving} />
      </ScrollView>
    </View>
  );
}
