/** 应用设置 Zustand Store */
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface SettingsState {
  pollingInterval: number;  // 状态轮询间隔（毫秒）
  biometricsEnabled: boolean;
  darkMode: boolean;

  setPollingInterval: (ms: number) => void;
  setBiometrics: (enabled: boolean) => void;
  setDarkMode: (enabled: boolean) => void;

  loadSettings: () => Promise<void>;
}

const SETTINGS_KEY = 'openclaw_settings';

export const useSettingsStore = create<SettingsState>((set) => ({
  pollingInterval: 30000,
  biometricsEnabled: false,
  darkMode: false,

  setPollingInterval: (ms) => set({ pollingInterval: ms }),
  setBiometrics: (enabled) => set({ biometricsEnabled: enabled }),
  setDarkMode: (enabled) => set({ darkMode: enabled }),

  loadSettings: async () => {
    try {
      const data = await SecureStore.getItemAsync(SETTINGS_KEY);
      if (data) {
        const settings = JSON.parse(data);
        set((state) => ({ ...state, ...settings }));
      }
    } catch {
      // 无数据，使用默认值
    }
  },
}));

// 设置变更时自动持久化
export function persistSettings() {
  useSettingsStore.subscribe((state) => {
    SecureStore.setItemAsync(SETTINGS_KEY, JSON.stringify({
      pollingInterval: state.pollingInterval,
      biometricsEnabled: state.biometricsEnabled,
      darkMode: state.darkMode,
    }));
  });
}
