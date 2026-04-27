/** App 入口 — React Navigation + Paper 主题 */
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSettingsStore, persistSettings } from './src/store/settings';
import { useInstanceStore } from './src/store/instances';
import { InstanceListScreen } from './src/screens/InstanceList';
import { AddInstanceScreen } from './src/screens/AddInstance';
import { InstanceDetailScreen } from './src/screens/InstanceDetail';

export type RootStackParamList = {
  Instances: undefined;
  AddInstance: { instanceId?: string };
  InstanceDetail: { instanceId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// 自定义主题
const appTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#1565c0',
    accent: '#2196f3',
  },
};

export default function App() {
  useEffect(() => {
    persistSettings();
    useInstanceStore.getState().loadFromStorage();
    useSettingsStore.getState().loadSettings();
  }, []);

  return (
    <PaperProvider theme={appTheme}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Instances"
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen name="Instances" component={InstanceListScreen} />
            <Stack.Screen name="AddInstance" component={AddInstanceScreen} />
            <Stack.Screen name="InstanceDetail" component={InstanceDetailScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </PaperProvider>
  );
}
