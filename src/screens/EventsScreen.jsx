// ─── EVENTS SCREEN ────────────────────────────────────────────────────────
// Live feeds from GET /api/v1/events with status + category filters.

import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, ACCENT } from "../theme";
import Header from "../components/layout/Header";
import Background from "../components/layout/Background";
import { FilterPill } from "../components/ui";
import { listEvents } from "../services/communicationService";
import { s } from "./EventsScreen.styles";

export const EVENT_CATEGORIES = {
  workshop: { label: "Workshop", icon: "celebration", accent: "purple" },
  exam: { label: "Exam", icon: "edit-note", accent: "red" },
  seminar: { label: "Seminar", icon: "school", accent: "blue" },
  sports: { label: "Sports", icon: "sports-soccer", accent: "green" },
  social: { label: "Social", icon: "groups", accent: "orange" },
  academic: { label: "Academic", icon: "school", accent: "blue" },
};

const STATUS_FILTERS = ["All", "Current", "Past"];
const CATEGORY_FILTERS = ["All", ...Object.keys(EVENT_CATEGORIES)];

const getEventStatus = (datetime) => {
  if (!datetime) return "Current";
  const eventDay = new Date(datetime);
  eventDay.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return eventDay >= today ? "Current" : "Past";
};

const EventCard = React.memo(function EventCard({ event }) {
  const catKey = event.category?.toLowerCase() || "academic";
  const cfg = EVENT_CATEGORIES[catKey] || EVENT_CATEGORIES.seminar;
  const accent = ACCENT[cfg.accent] || ACCENT.purple;
  const isPast = getEventStatus(event.datetime) === "Past";

  return (
    <View style={[s.card, isPast && s.cardPast]}>
      <View style={[s.iconCircle, { backgroundColor: accent.bg }]}>
        <MaterialIcons name={cfg.icon} size={20} color={accent.text} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.titleRow}>
          <Text style={s.title} numberOfLines={1}>
            {event.title}
          </Text>
          {isPast && (
            <View style={s.pastBadge}>
              <Text style={s.pastBadgeText}>Past</Text>
            </View>
          )}
        </View>

        <View style={s.metaRow}>
          <MaterialIcons name="event" size={12} color={COLORS.textTertiary} />
          <Text style={s.metaText}>
            {event.date} · {event.time}
          </Text>
        </View>
        <View style={s.metaRow}>
          <MaterialIcons name="place" size={12} color={COLORS.textTertiary} />
          <Text style={s.metaText}>{event.location}</Text>
        </View>

        <View style={[s.categoryTag, { backgroundColor: accent.bg }]}>
          <Text style={[s.categoryTagText, { color: accent.text }]}>
            {cfg.label}
          </Text>
        </View>
      </View>
    </View>
  );
});

const loadMappedEvents = async () => {
  const res = await listEvents();

  return (res || []).map((e) => {
    const start = e.start_time || e.date;
    const eventDate = start
      ? new Date(start).toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
        })
      : "TBA";
    const eventTime = start
      ? new Date(start).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    return {
      id: String(e.id),
      category: e.category || "academic",
      title: e.title || "University Event",
      datetime: start,
      date: eventDate,
      time: eventTime,
      location: e.location || "Campus",
    };
  });
};

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const mapped = await loadMappedEvents();
        if (!active) return;
        setErrorMsg(null);
        setEvents(mapped);
      } catch (err) {
        console.error("Failed to load events:", err);
        if (active) {
          setErrorMsg("Unable to retrieve events from server.");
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
      const mapped = await loadMappedEvents();
      setEvents(mapped);
    } catch (err) {
      console.error("Failed to load events:", err);
      setErrorMsg("Unable to retrieve events from server.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    return events
      .filter((e) => {
        const st =
          statusFilter === "All" || getEventStatus(e.datetime) === statusFilter;
        const cat =
          categoryFilter === "All" ||
          (e.category && e.category.toLowerCase() === categoryFilter.toLowerCase());
        return st && cat;
      })
      .sort((a, b) => new Date(a.datetime || 0) - new Date(b.datetime || 0));
  }, [events, statusFilter, categoryFilter]);

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <Background />
      <Header title="University Events" showBack />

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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterBar}
        style={s.filterScroll}
      >
        {STATUS_FILTERS.map((f) => (
          <FilterPill
            key={"st" + f}
            label={f}
            active={statusFilter === f}
            onPress={() => setStatusFilter(f)}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterBar}
        style={s.filterScroll}
      >
        {CATEGORY_FILTERS.map((f) => (
          <FilterPill
            key={"cat" + f}
            label={
              f === "All"
                ? "All Categories"
                : EVENT_CATEGORIES[f]?.label || f
            }
            active={categoryFilter === f}
            onPress={() => setCategoryFilter(f)}
          />
        ))}
      </ScrollView>

      {loading ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ color: COLORS.textSecondary, marginTop: 10 }}>
            Loading events...
          </Text>
        </View>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <EventCard event={item} />}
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
                name="event-busy"
                size={36}
                color={COLORS.textTertiary}
              />
              <Text style={s.emptyTitle}>No events found</Text>
              <Text style={s.emptySub}>
                {statusFilter !== "All" || categoryFilter !== "All"
                  ? "Try changing your status or category filters."
                  : "No university events scheduled currently."}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
