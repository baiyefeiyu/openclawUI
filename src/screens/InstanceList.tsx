/** 实例列表首页 */
import React, { useEffect, useCallback } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Appbar, Text, FAB, ActivityIndicator, Snackbar } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import { useInstanceStore } from '../store/instances';
import { InstanceCard } from '../components/InstanceCard';
import { checkHealth } from '../api/client';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Instances'>;

export function InstanceListScreen({ navigation }: Props) {
  const { instances, statuses, loading, loadFromStorage, setStatus, deleteInstance } = useInstanceStore();
  const [snackbar, setSnackbar] = React.useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });

  // 加载实例
  useEffect(() => {
    loadFromStorage();
  }, []);

  // 刷新时轮询状态
  const pollStatuses = useCallback(async () => {
    const { instances } = useInstanceStore.getState();
    for (const inst of instances) {
      // 从 SecureStore 恢复 token（store 中存了空字符串）
      const token = SecureStore.getItem(`token_${inst.id}`);
      if (!token) continue;

      const result = await checkHealth({ ...inst, token });
      setStatus(inst.id, {
        online: result.success,
        gatewayRunning: result.success && result.data?.gateway?.connected === true,
        model: result.data?.gateway?.model,
        error: result.error,
        lastSeen: new Date(),
      });
    }
  }, [setStatus]);

  useFocusEffect(
    useCallback(() => {
      pollStatuses();
      const timer = setInterval(pollStatuses, 30000);
      return () => clearInterval(timer);
    }, [pollStatuses])
  );

  const handleDelete = (id: string, name: string) => {
    deleteInstance(id);
    setSnackbar({ visible: true, message: `已删除: ${name}` });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.Content title="OpenClaw 实例管理" />
      </Appbar.Header>

      {instances.length === 0 ? (
        <View style={styles.center}>
          <Text variant="bodyLarge" style={{ color: '#999' }}>
            暂无实例，点击下方 + 添加
          </Text>
        </View>
      ) : (
        <FlatList
          data={instances}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <InstanceCard
              instance={item}
              status={statuses[item.id]}
              onPress={() => navigation.navigate('InstanceDetail', { instanceId: item.id })}
              onEdit={() => navigation.navigate('AddInstance', { instanceId: item.id })}
              onDelete={() => handleDelete(item.id, item.name)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 80 }}
        />
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('AddInstance', { instanceId: undefined })}
      />

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ ...snackbar, visible: false })}
        duration={2000}
      >
        {snackbar.message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 0 },
});
