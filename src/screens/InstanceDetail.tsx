/** 实例详情 + 控制面板 */
import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Appbar, Card, Text, Button, ActivityIndicator,
  Chip, Divider, Surface, IconButton,
} from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import { useInstanceStore } from '../store/instances';
import { GatewayWS, listSessions } from '../api/websocket';
import { checkHealth, checkStatus } from '../api/client';
import { SessionInfo, InstanceConfig } from '../api/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'InstanceDetail'>;

export function InstanceDetailScreen({ route }: Props) {
  const { instanceId } = route.params;
  const { instances, getStatus, setStatus } = useInstanceStore();

  const instance = instances.find((i) => i.id === instanceId);
  const status = getStatus(instanceId);

  const [ws, setWs] = useState<GatewayWS | null>(null);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [wsLoading, setWsLoading] = useState(false);
  const [error, setError] = useState<string>();

  // 获取完整配置（含 token）
  const getFullConfig = useCallback((): InstanceConfig | null => {
    if (!instance) return null;
    const token = require('expo-secure-store').SecureStore.getItem(`token_${instance.id}`);
    if (!token) return null;
    return { ...instance, token };
  }, [instance]);

  // HTTP 状态检查
  const refreshStatus = async () => {
    const config = getFullConfig();
    if (!config) return;

    setLoading(true);
    setError(undefined);

    const result = await checkHealth(config);
    setStatus(instanceId, {
      online: result.success,
      gatewayRunning: result.success && result.data?.gateway?.connected === true,
      model: result.data?.gateway?.model,
      error: result.error,
      lastSeen: new Date(),
    });
    setLoading(false);
  };

  // WebSocket 连接
  const connectWS = async () => {
    const config = getFullConfig();
    if (!config) return;

    setWsLoading(true);
    try {
      const gatewayWS = new GatewayWS(config);
      await gatewayWS.connect();
      setWs(gatewayWS);
      setWsConnected(true);

      // 获取会话列表
      const result = await listSessions(gatewayWS);
      if (result.success) {
        setSessions(result.data ?? []);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'WS 连接失败';
      setError(message);
    }
    setWsLoading(false);
  };

  const disconnectWS = () => {
    ws?.disconnect();
    setWs(null);
    setWsConnected(false);
    setSessions([]);
  };

  useFocusEffect(
    useCallback(() => {
      refreshStatus();
      return () => {
        ws?.disconnect();
      };
    }, [])
  );

  if (!instance) {
    return (
      <View style={styles.center}>
        <Text>实例未找到</Text>
      </View>
    );
  }

  return (
    <>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => { disconnectWS(); }} />
        <Appbar.Content title={instance.name} subtitle={`${instance.host}:${instance.port}`} />
        <Appbar.Action icon="refresh" onPress={refreshStatus} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        {/* 状态卡片 */}
        <Card style={styles.card}>
          <Card.Content>
            <Card.Title title="运行状态" />
            <Divider />
            <View style={styles.statusRow}>
              <Text variant="bodyMedium">在线:</Text>
              {loading ? (
                <ActivityIndicator size="small" style={{ marginLeft: 8 }} />
              ) : (
                <Chip
                  icon={status?.online ? 'check-circle' : 'close-circle'}
                  style={{
                    marginLeft: 8,
                    backgroundColor: status?.online ? '#e8f5e9' : '#ffebee',
                  }}
                >
                  {status?.online ? '在线' : '离线'}
                </Chip>
              )}
            </View>
            <View style={styles.statusRow}>
              <Text variant="bodyMedium">Gateway:</Text>
              <Chip style={{ marginLeft: 8 }}>
                {status?.gatewayRunning ? '运行中' : '未知'}
              </Chip>
            </View>
            {status?.model && (
              <View style={styles.statusRow}>
                <Text variant="bodyMedium">模型:</Text>
                <Text variant="bodyMedium" style={{ marginLeft: 8 }}>{status.model}</Text>
              </View>
            )}
            {status?.error && (
              <Text variant="bodySmall" style={{ color: '#f44336', marginTop: 8 }}>
                {status.error}
              </Text>
            )}

            <Button
              mode="outlined"
              onPress={refreshStatus}
              loading={loading}
              style={styles.refreshBtn}
            >
              刷新状态
            </Button>
          </Card.Content>
        </Card>

        {/* WebSocket 控制面板 */}
        <Card style={styles.card}>
          <Card.Content>
            <Card.Title title="实时连接 (WebSocket)" />
            <Divider />
            <View style={styles.statusRow}>
              <Text variant="bodyMedium">连接:</Text>
              {wsLoading ? (
                <ActivityIndicator size="small" style={{ marginLeft: 8 }} />
              ) : (
                <Chip
                  icon={wsConnected ? 'link-variant' : 'link-variant-off'}
                  style={{
                    marginLeft: 8,
                    backgroundColor: wsConnected ? '#e8f5e9' : '#ffebee',
                  }}
                >
                  {wsConnected ? '已连接' : '未连接'}
                </Chip>
              )}
            </View>

            {!wsConnected ? (
              <Button
                mode="contained"
                onPress={connectWS}
                loading={wsLoading}
                style={styles.wsButton}
              >
                连接 WebSocket
              </Button>
            ) : (
              <Button
                mode="outlined"
                onPress={disconnectWS}
                style={styles.wsButton}
              >
                断开连接
              </Button>
            )}
          </Card.Content>
        </Card>

        {/* 会话列表 */}
        {sessions.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Card.Title title={`会话 (${sessions.length})`} />
              <Divider />
              {sessions.slice(0, 10).map((s) => (
                <Surface key={s.id} style={styles.sessionItem}>
                  <Text variant="bodyMedium" numberOfLines={1}>
                    {s.name || s.id}
                  </Text>
                  {s.status && (
                    <Text variant="bodySmall" style={{ color: '#999' }}>
                      {s.status}
                    </Text>
                  )}
                </Surface>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* 配置信息 */}
        <Card style={styles.card}>
          <Card.Content>
            <Card.Title title="实例信息" />
            <Divider />
            <View style={styles.infoRow}>
              <Text variant="bodySmall" style={{ color: '#999' }}>地址</Text>
              <Text variant="bodyMedium">{instance.host}:{instance.port}</Text>
            </View>
            {instance.group && (
              <View style={styles.infoRow}>
                <Text variant="bodySmall" style={{ color: '#999' }}>分组</Text>
                <Text variant="bodyMedium">{instance.group}</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Text variant="bodySmall" style={{ color: '#999' }}>协议</Text>
              <Text variant="bodyMedium">{instance.useHttps ? 'HTTPS/WSS' : 'HTTP/WS'}</Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingBottom: 32 },
  card: { marginBottom: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  refreshBtn: { marginTop: 12 },
  wsButton: { marginTop: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  sessionItem: {
    padding: 10,
    marginVertical: 4,
    borderRadius: 4,
  },
  infoRow: { marginVertical: 6 },
});
