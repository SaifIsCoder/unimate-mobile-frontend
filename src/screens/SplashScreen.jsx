import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { styles } from "./SplashScreen.styles";

const { width, height } = Dimensions.get("window");

// ─── Main Splash Screen ───────────────────────────────────────────────────────
export default function SplashScreen({ onFinish }) {
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  // Animation values
  const [fadeFromBlack] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.72));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [glowOpacity] = useState(() => new Animated.Value(0));
  const [titleOpacity] = useState(() => new Animated.Value(0));
  const [titleY] = useState(() => new Animated.Value(18));
  const [taglineOpacity] = useState(() => new Animated.Value(0));
  const [taglineY] = useState(() => new Animated.Value(12));
  const [breatheAnim] = useState(() => new Animated.Value(1));
  const [exitOpacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1.045,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 1.0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ])
    );

    Animated.sequence([
      // 1. Fade in from black
      Animated.timing(fadeFromBlack, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),

      // 2. Logo scales + fades in
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 55,
          friction: 9,
          useNativeDriver: true,
        }),
        Animated.timing(glowOpacity, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),

      // 4. Title fades up
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(titleY, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),

      Animated.delay(200),

      // 5. Tagline fades up
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(taglineY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),

      // 6. Hold — breathe animation starts here
      Animated.delay(1800),

      // 7. Exit fade
      Animated.timing(exitOpacity, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      breathing.stop();
      onFinishRef.current?.();
    });

    // Start breathing mid-sequence (after logo appears)
    const breatheTimer = setTimeout(() => breathing.start(), 1600);
    return () => {
      clearTimeout(breatheTimer);
      breathing.stop();
    };
  }, [
    breatheAnim,
    exitOpacity,
    fadeFromBlack,
    glowOpacity,
    logoOpacity,
    logoScale,
    taglineOpacity,
    taglineY,
    titleOpacity,
    titleY,
  ]);

  return (
    <Animated.View style={[styles.root, { opacity: exitOpacity }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Base dark fade-in layer */}
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.blackBase, { opacity: fadeFromBlack }]}
      >
        <LinearGradient
          colors={["#0D0620", "#1A0A3C", "#2D1260", "#3B1F8C", "#4C2BAD"]}
          locations={[0, 0.25, 0.5, 0.75, 1]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Subtle grid overlay */}
        <View style={styles.gridOverlay} pointerEvents="none">
          {Array.from({ length: 8 }).map((_, i) => (
            <View key={i} style={styles.gridLine} />
          ))}
        </View>

        {/* Noise/texture dots */}
        {Array.from({ length: 28 }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.noiseDot,
              {
                top: Math.sin(i * 137.5) * height * 0.45 + height * 0.5,
                left: Math.cos(i * 137.5) * width * 0.45 + width * 0.5,
                opacity: 0.06 + (i % 5) * 0.015,
                width: 2 + (i % 3),
                height: 2 + (i % 3),
              },
            ]}
          />
        ))}
      </Animated.View>

      {/* ── Center content ── */}
      <View style={styles.centerContent}>
        {/* Glow halo behind logo */}
        <Animated.View style={[styles.glowHalo, { opacity: glowOpacity }]} />

        {/* Logo container with breathe + scale animations */}
        <Animated.View
          style={[
            styles.logoWrapper,
            {
              opacity: logoOpacity,
              transform: [{ scale: Animated.multiply(logoScale, breatheAnim) }],
            },
          ]}
        >
          <Image
            source={require("../../assets/images/splash-screen-icon.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* App name */}
        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [{ translateY: titleY }],
            marginTop: 32,
          }}
        >
          <Text style={styles.appName}>
            uni<Text style={styles.appNameAccent}>Mate</Text>
          </Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.View
          style={{
            opacity: taglineOpacity,
            transform: [{ translateY: taglineY }],
            marginTop: 10,
          }}
        >
          <Text style={styles.tagline}>Smarter Academics. Connected Students.</Text>
        </Animated.View>

        {/* AI badge */}
        {/* <Animated.View style={[styles.aiBadge, { opacity: taglineOpacity }]}>
          <View style={styles.aiBadgeDot} />
          <Text style={styles.aiBadgeText}>Powered by AI</Text>
        </Animated.View> */}
      </View>

      {/* Bottom wordmark */}
      <Animated.View style={[styles.bottomMark, { opacity: taglineOpacity }]}>
        <Text style={styles.bottomMarkText}>ACADEMIC INTELLIGENCE PLATFORM</Text>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
