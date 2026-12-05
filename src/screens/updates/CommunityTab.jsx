// ─── COMMUNITY TAB ───────────────────────────────────────────────────────────
import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme";
import { FilterPill } from "../../components/ui";
import {
  listCommunityPosts,
  toggleLike,
  getComments,
  createComment,
} from "../../services/communityService";
import { s, pc, cs } from "./CommunityTab.styles";

// ── CONFIG ───────────────────────────────────────────────────
const TYPE_CFG = {
  internship: { label: "Internship", icon: "work", color: "#7C3AED" },
  competition: { label: "Competition", icon: "emoji-events", color: "#D97706" },
  gpa_milestone: { label: "GPA Milestone", icon: "star", color: "#059669" },
  project_completion: { label: "Project", icon: "rocket-launch", color: "#2563EB" },
  certification: { label: "Certified", icon: "workspace-premium", color: "#DC2626" },
  custom: { label: "Achievement", icon: "track-changes", color: "#6B7280" },
};

const FILTERS = [
  "All",
  "internship",
  "competition",
  "gpa_milestone",
  "project_completion",
  "certification",
];

// ── COMMENT SHEET ────────────────────────────────────────────
const CommentSheet = ({ post, onClose, onSubmit }) => {
  const [text, setText] = useState("");
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(Boolean(post?.id));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!post?.id) return;
    getComments(post.id)
      .then((data) => {
        if (active) setComments(data);
      })
      .catch((err) => console.error("Error loading comments:", err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [post?.id]);

  const handleSend = async () => {
    if (!text.trim() || submitting) return;
    try {
      setSubmitting(true);
      const newComment = await onSubmit(text.trim());
      if (newComment) {
        setComments((prev) => [...prev, newComment]);
      }
      setText("");
    } catch (err) {
      console.error("Failed to send comment:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={cs.sheet}>
      <View style={cs.handle} />
      <Text style={cs.title}>Comments ({comments.length})</Text>

      {loading ? (
        <View style={{ paddingVertical: 20, alignItems: "center" }}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={{ marginTop: 8, fontSize: 12, color: COLORS.textSecondary }}>
            Loading comments...
          </Text>
        </View>
      ) : comments.length === 0 ? (
        <View style={{ paddingVertical: 20, alignItems: "center" }}>
          <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
            No comments yet. Start the conversation!
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ maxHeight: 220, marginBottom: 10 }}
          showsVerticalScrollIndicator={false}
        >
          {comments.map((c, i) => (
            <View key={c.id || i} style={cs.row}>
              <View style={cs.avatar}>
                <Text style={cs.avatarText}>
                  {(
                    c.author_name?.charAt(0) ||
                    c.author_email?.charAt(0) ||
                    "U"
                  ).toUpperCase()}
                </Text>
              </View>
              <View style={cs.body}>
                <View style={cs.meta}>
                  <Text style={cs.author}>
                    {c.author_name || c.author_email?.split("@")[0] || "Student"}
                  </Text>
                  {c.created_at && (
                    <Text style={cs.time}>
                      {new Date(c.created_at).toLocaleDateString()}
                    </Text>
                  )}
                </View>
                <Text style={cs.commentText}>{c.content}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={cs.inputRow}>
        <TextInput
          style={cs.input}
          placeholder="Write a comment..."
          placeholderTextColor={COLORS.textTertiary}
          value={text}
          onChangeText={setText}
          multiline
        />
        <TouchableOpacity
          style={[cs.sendBtn, (!text.trim() || submitting) && cs.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim() || submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={cs.sendBtnText}>Send</Text>
          )}
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={cs.closeBtn} onPress={onClose}>
        <Text style={cs.closeBtnText}>Close</Text>
      </TouchableOpacity>
    </View>
  );
};

// ── POST CARD ────────────────────────────────────────────────
const PostCard = React.memo(({ item, onLike, onComment }) => {
  const cfg = TYPE_CFG[item.type] || TYPE_CFG.custom;
  const isTeacher = item.authorRole === "teacher";
  return (
    <View style={pc.card}>
      <View style={pc.top}>
        <View style={[pc.avatar, isTeacher && pc.avatarTeacher]}>
          <Text style={[pc.avatarText, isTeacher && pc.avatarTextTeacher]}>
            {item.authorInitial}
          </Text>
        </View>
        <View style={pc.authorInfo}>
          <View style={pc.nameRow}>
            <Text style={pc.authorName}>{item.authorName}</Text>
          </View>
          <Text style={pc.meta}>
            {isTeacher ? "Faculty" : item.semester || "Student"} · {item.timeAgo}
          </Text>
        </View>
        <View style={[pc.typePill, { backgroundColor: cfg.color + "18" }]}>
          <MaterialIcons name={cfg.icon} size={11} color={cfg.color} />
          <Text style={[pc.typeLabel, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>
      <Text style={pc.title}>{item.title}</Text>
      <Text style={pc.body}>{item.body}</Text>
      {item.image && (
        <Image
          source={{ uri: item.image }}
          style={pc.postImage}
          resizeMode="cover"
        />
      )}
      <View style={pc.divider} />
      <View style={pc.actions}>
        <TouchableOpacity
          style={pc.actionBtn}
          onPress={() => onLike(item.id)}
        >
          <MaterialIcons
            name={item.liked ? "favorite" : "favorite-border"}
            size={16}
            color={item.liked ? "#E11D48" : COLORS.textSecondary}
          />
          <Text style={[pc.actionCount, item.liked && pc.actionCountLiked]}>
            {item.likesCount}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={pc.actionBtn}
          onPress={() => onComment(item)}
        >
          <MaterialIcons
            name="chat-bubble-outline"
            size={16}
            color={COLORS.textSecondary}
          />
          <Text style={pc.actionCount}>{item.commentsCount}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

PostCard.displayName = "PostCard";

// ── MAIN ─────────────────────────────────────────────────────
export default function CommunityTab({ navigation }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedPost, setSelectedPost] = useState(null);

  const fetchPosts = useCallback(async () => {
    try {
      const res = await listCommunityPosts();

      // Map backend to UI schema preserving type, liked, image_url
      const mapped = res.map((p) => ({
        id: String(p.id),
        authorName:
          p.author_name || p.author_email?.split("@")[0] || "Unknown",
        authorInitial: (
          p.author_name?.charAt(0) ||
          p.author_email?.charAt(0) ||
          "U"
        ).toUpperCase(),
        authorRole: p.author_role || "student",
        semester: p.semester ? `Semester ${p.semester}` : "",
        type: p.type || "custom",
        title: p.title,
        body: p.content,
        likesCount: parseInt(p.like_count, 10) || 0,
        liked: Boolean(p.liked || p.is_liked || p.user_liked),
        commentsCount: parseInt(p.comment_count, 10) || 0,
        timeAgo: p.created_at
          ? new Date(p.created_at).toLocaleDateString()
          : "Just now",
        image: p.image_url || p.image || null,
      }));

      setPosts(mapped);
    } catch (err) {
      console.error("Failed to load community posts:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listCommunityPosts()
      .then((res) => {
        if (!active) return;
        const mapped = res.map((p) => ({
          id: String(p.id),
          authorName:
            p.author_name || p.author_email?.split("@")[0] || "Unknown",
          authorInitial: (
            p.author_name?.charAt(0) ||
            p.author_email?.charAt(0) ||
            "U"
          ).toUpperCase(),
          authorRole: p.author_role || "student",
          semester: p.semester ? `Semester ${p.semester}` : "",
          type: p.type || "custom",
          title: p.title,
          body: p.content,
          likesCount: parseInt(p.like_count, 10) || 0,
          liked: Boolean(p.liked || p.is_liked || p.user_liked),
          commentsCount: parseInt(p.comment_count, 10) || 0,
          timeAgo: p.created_at
            ? new Date(p.created_at).toLocaleDateString()
            : "Just now",
          image: p.image_url || p.image || null,
        }));
        setPosts(mapped);
      })
      .catch((err) => console.error("Failed to load community posts:", err))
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
    fetchPosts();
  };

  const filtered = useMemo(
    () =>
      activeFilter === "All"
        ? posts
        : posts.filter((p) => p.type === activeFilter),
    [activeFilter, posts],
  );

  const handleLike = useCallback(async (id) => {
    let target = null;
    setPosts((prev) => {
      target = prev.find((p) => p.id === id);
      if (!target) return prev;
      const wasLiked = target.liked;
      return prev.map((p) =>
        p.id === id
          ? {
              ...p,
              liked: !wasLiked,
              likesCount: wasLiked
                ? Math.max(0, p.likesCount - 1)
                : p.likesCount + 1,
            }
          : p,
      );
    });
    if (!target) return;
    const wasLiked = target.liked;
    try {
      await toggleLike(id, wasLiked);
    } catch (err) {
      console.error("Failed to toggle like:", err?.message || err);
      // If error indicates already liked, keep it marked as liked rather than reverting
      const isAlreadyLikedError =
        err?.status === 400 &&
        (err?.message?.includes("already liked") ||
          err?.payload?.error?.message?.includes("already liked"));

      if (isAlreadyLikedError) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  liked: true,
                }
              : p,
          ),
        );
      } else {
        // Revert if it fails
        setPosts((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  liked: wasLiked,
                  likesCount: target.likesCount,
                }
              : p,
          ),
        );
      }
    }
  }, []);

  const handleOpenComment = useCallback((post) => {
    setSelectedPost(post);
  }, []);

  const keyExtractor = useCallback((item) => String(item.id), []);

  const renderPostItem = useCallback(
    ({ item }) => (
      <PostCard
        item={item}
        onLike={handleLike}
        onComment={handleOpenComment}
      />
    ),
    [handleLike, handleOpenComment],
  );

  const handleCommentSubmit = async (text) => {
    if (!selectedPost) return null;
    try {
      const res = await createComment(selectedPost.id, { content: text });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === selectedPost.id
            ? { ...p, commentsCount: p.commentsCount + 1 }
            : p,
        ),
      );
      return (
        res?.data || {
          content: text,
          author_name: "You",
          created_at: new Date().toISOString(),
        }
      );
    } catch (err) {
      console.error("Failed to post comment", err);
      throw err;
    }
  };

  if (loading) {
    return (
      <View
        style={[
          s.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ color: COLORS.textSecondary, marginTop: 10 }}>
          Loading community posts...
        </Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterBar}
        style={s.filterScroll}
      >
        {FILTERS.map((f) => (
          <FilterPill
            key={f}
            label={f === "All" ? "All" : TYPE_CFG[f]?.label || f}
            active={activeFilter === f}
            onPress={() => setActiveFilter(f)}
          />
        ))}
      </ScrollView>

      <FlatList
        style={{ flex: 1 }}
        data={filtered}
        keyExtractor={keyExtractor}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
        renderItem={renderPostItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          filtered.length === 0
            ? { flex: 1, justifyContent: "center", alignItems: "center" }
            : { paddingBottom: 65 }
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <MaterialIcons
              name="emoji-events"
              size={36}
              color={COLORS.textTertiary}
              style={s.emptyIcon}
            />
            <Text style={s.emptyTitle}>No achievements yet</Text>
            <Text style={s.emptySub}>
              Be the first to share a win with your department.
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={s.fab}
        onPress={() => navigation.navigate("CreateCommunityPost")}
        activeOpacity={0.85}
      >
        <Text style={s.fabText}>+ Share</Text>
      </TouchableOpacity>

      {selectedPost && (
        <View style={s.overlay}>
          <TouchableOpacity
            style={s.backdrop}
            onPress={() => setSelectedPost(null)}
          />
          <CommentSheet
            post={selectedPost}
            onClose={() => setSelectedPost(null)}
            onSubmit={handleCommentSubmit}
          />
        </View>
      )}
    </View>
  );
}
