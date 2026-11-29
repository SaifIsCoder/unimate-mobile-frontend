const { transformFileSync } = require("@babel/core");
const { existsSync } = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");

// Load app modules with the project's Babel tooling. Native presentation and
// storage are supplied by the test, while React and the shared API client run normally.
function createMobileRuntime({ baseUrl, os = "ios" } = {}) {
  const session = { user: { id: "test-student" }, focused: true };
  const values = new Map();
  const animation = { start() {}, stop() {} };
  const noop = () => {};
  const native = {
    View: "View",
    Text: "Text",
    TouchableOpacity: "TouchableOpacity",
    Platform: { OS: os },
    UIManager: {},
    StyleSheet: { create: (styles) => styles },
    LayoutAnimation: { configureNext: noop, Presets: {} },
    Animated: { Value: class {}, View: "View", loop: () => animation, sequence: noop, timing: noop },
  };
  const modules = new Map();
  const mocks = {
    "react-native": native,
    "@react-navigation/native": { useIsFocused: () => session.focused },
    "@react-native-async-storage/async-storage": {
      async getItem(key) { return values.get(key) ?? null; },
      async setItem(key, value) { values.set(key, value); },
      async removeItem(key) { values.delete(key); },
    },
    "expo-secure-store": { async isAvailableAsync() { return false; } },
    "expo-linear-gradient": { LinearGradient: "LinearGradient" },
    "@expo/vector-icons": { MaterialIcons: "MaterialIcons" },
  };

  function loadFile(filename) {
    const absolute = path.resolve(projectRoot, filename);
    const ctx = path.join(projectRoot, "src/context/UserContext");
    if (absolute === ctx) return { useUser: () => ({ user: session.user }) };
    if (absolute === path.join(projectRoot, "src/theme")) {
      return { COLORS: { primary: "#7025cf", gradientPurple: ["#7025cf", "#5832a0"] } };
    }

    const resolved = [absolute, absolute + ".js", absolute + ".jsx"].find(existsSync);
    if (modules.has(resolved)) return modules.get(resolved).exports;

    const module = { exports: {} };
    modules.set(resolved, module);
    const { code } = transformFileSync(resolved, {
      babelrc: false,
      configFile: false,
      plugins: [
        "@babel/plugin-transform-react-jsx",
        "@babel/plugin-transform-modules-commonjs",
      ],
    });
    const loadImport = (name) => {
      if (name.startsWith(".")) return loadFile(path.resolve(path.dirname(resolved), name));
      return mocks[name] ?? require(name);
    };
    const evaluate = new Function("require", "module", "exports", "process", code);
    evaluate(loadImport, module, module.exports, { env: { EXPO_PUBLIC_API_BASE_URL: baseUrl } });
    return module.exports;
  }

  return { load: loadFile, session };
}

module.exports = { createMobileRuntime };
