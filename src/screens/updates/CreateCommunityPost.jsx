import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import AchievementSelector from "../../components/community/AchievementSelector";
import PostPreview from "../../components/community/PostPreview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Background from "../../components/layout/Background";
import { BackButton } from "../../components/common";
import { useUser } from "../../context/UserContext";
import { createCommunityPost } from "../../services/communityService";
import { uploadImage } from "../../services/uploadService";
import { styles } from "./CreateCommunityPost.styles";

const MAX_TITLE = 100;
const MAX_BODY = 500;

export default function CreateCommunityPost({ navigation }) {
  const { user } = useUser();
  const [type, setType] = useState("custom");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const insets = useSafeAreaInsets();

  const previewUser = useMemo(
    () => ({
      name: user?.name || "Student",
      role: user?.department || user?.program || "Student",
      semester: user?.semester ? `Semester ${user.semester}` : "",
    }),
    [user],
  );

  const isValid = useMemo(() => {
    return title.trim().length > 0 && body.trim().length > 0;
  }, [title, body]);

  const handlePickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please grant camera roll access to attach an image to your post.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions?.Images || "images",
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImage(result.assets[0].uri);
      }
    } catch (err) {
      console.error("Failed to pick image:", err);
      Alert.alert("Error", "Could not select the image from your gallery.");
    }
  };

  const handleSubmit = async () => {
    if (!isValid || loading) return;

    try {
      setLoading(true);

      let uploadedUrl = null;
      if (image) {
        try {
          uploadedUrl = await uploadImage(image);
        } catch (uploadErr) {
          Alert.alert(
            "Upload Error",
            "Failed to upload the attached photo. Please check your connection and try again.",
          );
          setLoading(false);
          return;
        }
      }

      await createCommunityPost({
        title: title.trim(),
        content: body.trim(),
        type: type || "custom",
        image_url: uploadedUrl,
      });

      Alert.alert(
        "Post Shared",
        "Your achievement has been posted to your department community!",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      console.error("Create post error:", e);
      Alert.alert(
        "Publication Failed",
        e?.message || "An unexpected error occurred while creating your post.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 16, paddingBottom: 40 },
      ]}
    >
      <Background />

      {/* HEADER */}
      <View style={styles.headerRow}>
        <BackButton />
        <Text style={styles.header}>Share Achievement</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* TYPE SELECTOR */}
        <Text style={styles.label}>Select Type</Text>
        <AchievementSelector selected={type} onSelect={setType} />

        {/* TITLE */}
        <Text style={styles.label}>Title</Text>
        <TextInput
          placeholder="What's your achievement?"
          value={title}
          onChangeText={(text) => {
            if (text.length <= MAX_TITLE) setTitle(text);
          }}
          style={styles.input}
        />
        <Text style={styles.counter}>
          {title.length}/{MAX_TITLE}
        </Text>

        {/* BODY */}
        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="Tell us more about it..."
          value={body}
          multiline
          onChangeText={(text) => {
            if (text.length <= MAX_BODY) setBody(text);
          }}
          style={[styles.input, styles.textarea]}
        />
        <Text style={styles.counter}>
          {body.length}/{MAX_BODY}
        </Text>

        {/* IMAGE */}
        <Text style={styles.label}>Attachment</Text>
        <Pressable style={styles.imageBtn} onPress={handlePickImage}>
          {image ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: image }} style={styles.imagePreview} />
              <Pressable
                style={styles.removeImage}
                onPress={() => setImage(null)}
              >
                <Ionicons name="close-circle" size={24} color="#EF4444" />
              </Pressable>
            </View>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera-outline" size={32} color="#9CA3AF" />
              <Text style={styles.imagePlaceholderText}>Add Photo</Text>
            </View>
          )}
        </Pressable>

        {/* PREVIEW */}
        <Text style={styles.label}>Preview</Text>
        <PostPreview
          type={type}
          title={title}
          body={body}
          user={previewUser}
        />

        {/* ACTIONS */}
        <View style={styles.actions}>
          <Pressable
            style={styles.cancel}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>

          <Pressable
            style={[styles.post, (!isValid || loading) && { opacity: 0.5 }]}
            disabled={!isValid || loading}
            onPress={handleSubmit}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.postText}>Post</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
