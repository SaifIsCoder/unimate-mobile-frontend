import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from "react-native";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";

// ── Import your existing shared components ────────────────
import Header from "../../components/layout/Header";
import Background from "../../components/layout/Background";
import { AIBriefCard } from "../../components/ui";
import { useAIRequest } from "../../hooks/useAIRequest";
import { getGradeProjection } from "../../services/aiService";
import { updateGpaGoals } from "../../services/gradeService";
import { s, C } from "./SetGPAGoalScreen.styles";


// ── SUMMARY CARD ──────────────────────────────────────────
// Mirrors: <div class="bg-surface-container-lowest p-gap-loose rounded-xl ...">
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
// Mirrors: <section class="bg-surface-container-lowest p-6 rounded-[18px] ...">
const TargetSlider = ({ cgpa, minimum, onValueChange, onSlidingComplete }) => {
  const isHighTarget = cgpa > 3.8;
  const pillBg = isHighTarget ? C.errorContainer : C.primaryFixed;
  const pillTextColor = isHighTarget ? C.error : C.primary;

  // Slider progress % for the filled track overlay
  const percent = ((cgpa - minimum) / (4 - minimum)) * 100;

  return (
    <View style={s.sliderSection}>
      {/* Header row */}
      <View style={s.sliderHeader}>
        <Text style={s.sliderTitle}>Target CGPA Goal</Text>
        <View style={[s.cgpaPill, { backgroundColor: pillBg }]}>
          <Text style={[s.cgpaPillText, { color: pillTextColor }]}>
            {cgpa.toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Custom slider with filled track */}
      <View style={s.sliderTrackWrapper}>
        {/* Background track */}
        <View style={s.trackBg} />
        {/* Filled track */}
        <View style={[s.trackFill, { width: `${percent}%` }]} />
        {/* RN Slider (thumb only; track set transparent) */}
        <Slider
          style={s.slider}
          minimumValue={minimum}
          maximumValue={4.0}
          step={0.01}
          value={cgpa}
          onValueChange={onValueChange}
          onSlidingComplete={onSlidingComplete}
          minimumTrackTintColor="transparent"
          maximumTrackTintColor="transparent"
          thumbTintColor={C.primary}
        />
      </View>

      {/* Labels row */}
      <View style={s.sliderLabels}>
        <Text style={s.sliderLabelText}>{minimum.toFixed(1)}</Text>
        <Text style={s.sliderLabelText}>4.0</Text>
      </View>
    </View>
  );
};

// ── INTENSITY BUTTONS ─────────────────────────────────────
// Mirrors: <div class="grid grid-cols-3 gap-gap-tight">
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
const ApplyButton = ({ onPress, saving, saveError }) => (
  <View style={s.applyWrapper}>
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        s.applyBtn,
        pressed && { transform: [{ scale: 0.95 }] },
      ]}
      onPress={onPress}
      disabled={saving}
    >
      <Text style={s.applyBtnText}>{saving ? "Saving…" : "Apply Goal Configuration"}</Text>
      <MaterialIcons name="check-circle" size={20} color={C.onPrimary} />
    </Pressable>
    {saveError && <Text style={s.applyHint}>Could not save your goal. Try again.</Text>}
  </View>
);


// ── MAIN SCREEN ───────────────────────────────────────────
export default function CgpaGoalScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const savedTarget = route?.params?.targetCgpa ?? 3;
  const [cgpa, setCgpa] = useState(savedTarget);
  const [target, setTarget] = useState(savedTarget);
  const [intensity, setIntensity] = useState(route?.params?.studyIntensity || "balanced");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const load = useCallback(() => getGradeProjection(target, intensity), [target, intensity]);
  const projection = useAIRequest(load);
  const { currentCgpa, remainingCredits, requiredGpa, strategicAdvice } = projection.data || {};
  const hasRequiredGpa = Number.isFinite(requiredGpa);
  const summary = hasRequiredGpa
    ? `Required GPA: ${requiredGpa.toFixed(2)}. ${strategicAdvice || ""}`.trim()
    : strategicAdvice;

  const saveGoal = async () => {
    setSaving(true);
    setSaveError(false);
    try {
      await updateGpaGoals({ targetCgpa: cgpa, studyIntensity: intensity });
      navigation.goBack();
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Background />

      {/* TOP HEADER — reuse existing component with back arrow */}
      <Header title="Set Your Goal" showBack />

      {/* SCROLLABLE CONTENT */}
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
          <SummaryCard label="CURRENT CGPA" value={Number.isFinite(currentCgpa) ? currentCgpa.toFixed(2) : "—"} unit="/ 4.0" />
          <SummaryCard label="REMAINING CREDITS" value={remainingCredits ?? "—"} unit="Hrs" />
        </View>

        {/* 2. Target Slider */}
        <TargetSlider
          cgpa={cgpa}
          minimum={savedTarget < 3 ? 0 : 3}
          onValueChange={(value) => setCgpa(Number(value.toFixed(2)))}
          onSlidingComplete={(value) => {
            const next = Number(value.toFixed(2));
            setCgpa(next);
            setTarget(next);
          }}
        />

        <AIBriefCard
          title="GPA projection"
          data={summary}
          loading={projection.loading || cgpa !== target}
          error={projection.error}
          onRetry={projection.refresh}
          collapsible={false}
        />

        {/* 4. Intensity */}
        <IntensitySelector selected={intensity} onSelect={setIntensity} />

        {/* 5. Apply */}
        <ApplyButton onPress={saveGoal} saving={saving} saveError={saveError} />
      </ScrollView>

      {/* BOTTOM NAV */}
    </View>
  );
}

// ── STYLES ────────────────────────────────────────────────
