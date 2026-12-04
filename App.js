// ─── APP.JS — UniMate Student App ─────────────────────────────────────────────
// Entry point. Manages the global state and React Navigation stack.
import './ReactotronConfig';
import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { UserProvider } from './src/context/UserContext';
import { NotificationProvider } from './src/context/NotificationContext';
import RootNavigator from './src/navigation';
import SplashScreen from './src/screens/SplashScreen';

export default function App() {
  const [isSplashVisible, setIsSplashVisible] = useState(true);

  if (isSplashVisible) {
    return <SplashScreen onFinish={() => setIsSplashVisible(false)} />;
  }

  return (
      <SafeAreaProvider>
        <UserProvider>
          <NotificationProvider>
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
          </NotificationProvider>
        </UserProvider>
      </SafeAreaProvider>
  );
}
