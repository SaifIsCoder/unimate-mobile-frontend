require('dotenv').config();

module.exports = {
  expo: {
    owner: "saif.dev",
    scheme: "unimate",
    name: "uniMate",
    slug: "unimate",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    updates: {
      url: "https://u.expo.dev/90ef3ea7-20b4-448d-94d3-f20d50cb7b3d"
    },
    ios: {
      supportsTablet: true,
      runtimeVersion: {
        policy: "appVersion"
      }
    },
    android: {
      package: "com.saif.unimate",
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      runtimeVersion: "1.0.0",
      usesCleartextTraffic: true
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    extra: {
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
      eas: {
        projectId: "90ef3ea7-20b4-448d-94d3-f20d50cb7b3d"
      }
    },
    plugins: [
      "expo-secure-store",
      "expo-status-bar"
    ]
  }
};
