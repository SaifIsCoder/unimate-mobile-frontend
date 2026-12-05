import { NativeModules, Platform } from "react-native";
import Constants from "expo-constants";

let reactotron = null;

if (__DEV__ && Platform.OS !== "web") {
  // eslint-disable-next-line global-require
  const Reactotron = require("reactotron-react-native").default;

  // Method 1: Expo host URI (standard and reliable in Expo Go)
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost || "";
  let scriptHostname = "localhost";

  if (hostUri) {
    scriptHostname = hostUri.split(":")[0];
  } else {
    // Method 2: React Native NativeSourceCode
    const scriptURL = NativeModules.SourceCode?.scriptURL || NativeModules.NativeSourceCode?.scriptURL;
    if (scriptURL) {
      scriptHostname = scriptURL.split("://")[1]?.split(":")[0] || scriptHostname;
    }
  }

  // Fallback: PC's Wi-Fi IP if running on Android device and IP resolved to localhost
  if (!scriptHostname || scriptHostname === "localhost") {
    if (Platform.OS === "android") {
      scriptHostname = "192.168.100.4";
    }
  }

  reactotron = Reactotron.configure({
    host: scriptHostname,
    name: "UniMate Mobile",
  })
    .useReactNative({
      asyncStorage: true,
      networking: {
        ignoreUrls: /symbolicate/,
      },
    })
    .connect();
}

export default reactotron;
