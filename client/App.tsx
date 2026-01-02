import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { GameProvider, useGame } from './src/context/GameContext';
import WelcomeScreen from './src/screens/WelcomeScreen';
import LobbyScreen from './src/screens/LobbyScreen';
import GameTableScreen from './src/screens/GameTableScreen';
import { useFonts, Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { Outfit_700Bold } from '@expo-google-fonts/outfit';
import * as SplashScreen from 'expo-splash-screen';
import { Theme } from './src/utils/Theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import CompanySplash from './src/components/CompanySplash';

SplashScreen.preventAutoHideAsync();

const AppContent = () => {
  const { room, error } = useGame();

  if (error) {
    // Basic error display for now
    return (
      <View style={styles.center}>
        <Text style={{ color: 'red' }}>{error}</Text>
      </View>
    );
  }

  if (!room) {
    return <WelcomeScreen />;
  }

  if (room.status === 'waiting') {
    return <LobbyScreen />;
  }

  return <GameTableScreen />;
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Outfit_700Bold,
  });

  const [showSplash, setShowSplash] = useState(true);

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={[styles.container, styles.center]} onLayout={onLayoutRootView}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  if (showSplash) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <CompanySplash onFinish={() => setShowSplash(false)} />
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GameProvider>
        <View style={styles.container}>
          <AppContent />
          <StatusBar style="light" />
        </View>
      </GameProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  }
});
