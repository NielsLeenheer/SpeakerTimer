import React, { useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';

import { useTimer } from './src/useTimer';
import { SetupTimeScreen } from './src/screens/SetupTimeScreen';
import { AgendaEditorScreen } from './src/screens/AgendaEditorScreen';
import { RunScreen } from './src/screens/RunScreen';
import { COLORS } from './src/colors';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_700Bold,
  });

  const timer = useTimer();

  // 'time' = setup time dial, 'agenda' = agenda editor
  const [setupScreen, setSetupScreen] = useState('time');

  // Checkoff state: { [segId]: elapsedMsAtCheckoff }
  const [checkoffs, setCheckoffs] = useState({});

  const resetAll = () => {
    timer.reset();
    setCheckoffs({});
    setSetupScreen('time');
  };

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={COLORS.green} size="large" />
      </View>
    );
  }

  const showRun = timer.phase === 'running' || timer.phase === 'paused';

  return (
    <>
      <StatusBar style="light" />
      {showRun ? (
        <RunScreen
          timer={timer}
          checkoffs={checkoffs}
          setCheckoffs={setCheckoffs}
          onReset={resetAll}
        />
      ) : setupScreen === 'agenda' ? (
        <AgendaEditorScreen
          timer={timer}
          onBack={() => setSetupScreen('time')}
        />
      ) : (
        <SetupTimeScreen
          timer={timer}
          onAgenda={() => setSetupScreen('agenda')}
        />
      )}
    </>
  );
}
