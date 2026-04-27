/** 实例列表 Zustand Store */
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { InstanceConfig, InstanceStatus } from '../api/types';
import { generateId } from '../utils/validation';

const STORAGE_KEY = 'openclaw_instances';

interface InstanceState {
  instances: InstanceConfig[];
  statuses: Record<string, InstanceStatus>;
  loading: boolean;

  // CRUD 操作
  addInstance: (config: Omit<InstanceConfig, 'id'>) => Promise<void>;
  updateInstance: (id: string, config: Partial<InstanceConfig>) => Promise<void>;
  deleteInstance: (id: string) => Promise<void>;

  // 状态管理
  setStatus: (id: string, status: InstanceStatus) => void;
  getStatus: (id: string) => InstanceStatus | undefined;

  // 持久化
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
}

export const useInstanceStore = create<InstanceState>((set, get) => ({
  instances: [],
  statuses: {},
  loading: false,

  addInstance: async (config) => {
    const newConfig: InstanceConfig = { ...config, id: generateId() };
    // Token 存入 SecureStore
    await SecureStore.setItemAsync(`token_${newConfig.id}`, newConfig.token);

    const configWithoutToken = { ...newConfig, token: '' };
    set((state) => {
      const updated = [...state.instances, configWithoutToken];
      return { instances: updated };
    });
    await get().saveToStorage();
  },

  updateInstance: async (id, updates) => {
    set((state) => ({
      instances: state.instances.map((inst) =>
        inst.id === id ? { ...inst, ...updates } : inst
      ),
    }));

    // 如果更新了 token，更新 SecureStore
    if (updates.token) {
      await SecureStore.setItemAsync(`token_${id}`, updates.token);
    }

    await get().saveToStorage();
  },

  deleteInstance: async (id) => {
    await SecureStore.deleteItemAsync(`token_${id}`).catch(() => {});

    set((state) => {
      const { [id]: _, ...restStatuses } = state.statuses;
      return {
        instances: state.instances.filter((inst) => inst.id !== id),
        statuses: restStatuses,
      };
    });
    await get().saveToStorage();
  },

  setStatus: (id, status) => {
    set((state) => ({
      statuses: { ...state.statuses, [id]: status },
    }));
  },

  getStatus: (id) => get().statuses[id],

  loadFromStorage: async () => {
    set({ loading: true });
    try {
      const data = await SecureStore.getItemAsync(STORAGE_KEY);
      if (data) {
        const instances: InstanceConfig[] = JSON.parse(data);
        // 从 SecureStore 恢复 token
        const restored = instances.map((inst) => ({
          ...inst,
          token: SecureStore.getItem(`token_${inst.id}`) || inst.token,
        }));
        set({ instances: restored });
      }
    } catch {
      // 首次使用，无数据
    }
    set({ loading: false });
  },

  saveToStorage: async () => {
    // 存配置（不含 token）
    const data = get().instances.map(({ token, ...rest }) => rest);
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(data));
  },
}));
