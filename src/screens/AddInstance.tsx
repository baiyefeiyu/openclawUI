/** 添加/编辑实例表单 */
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Appbar, TextInput, Button, Chip, ActivityIndicator, Text, Snackbar } from 'react-native-paper';
import { useInstanceStore } from '../store/instances';
import { AuthTokenInput } from '../components/AuthTokenInput';
import { validateHost, validatePort, validateToken } from '../utils/validation';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'AddInstance'>;

export function AddInstanceScreen({ route, navigation }: Props) {
  const { instanceId } = route.params;
  const isEditing = !!instanceId;

  const { instances, addInstance, updateInstance } = useInstanceStore();

  const existing = instances.find((i) => i.id === instanceId);

  const [name, setName] = useState(existing?.name ?? '');
  const [host, setHost] = useState(existing?.host ?? '');
  const [port, setPort] = useState(existing?.port?.toString() ?? '18789');
  const [token, setToken] = useState(existing?.token ?? '');
  const [group, setGroup] = useState(existing?.group ?? '');
  const [useHttps, setUseHttps] = useState(existing?.useHttps ?? false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const hostErr = validateHost(host);
    if (hostErr) errs.host = hostErr;
    const portErr = validatePort(port);
    if (portErr) errs.port = portErr;
    const tokenErr = validateToken(token);
    if (tokenErr) errs.token = tokenErr;
    if (!name.trim()) errs.name = '名称不能为空';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);

    try {
      const config = {
        name: name.trim(),
        host: host.trim(),
        port: parseInt(port, 10),
        token: token.trim(),
        group: group.trim() || undefined,
        useHttps,
      };

      if (isEditing && instanceId) {
        await updateInstance(instanceId, config);
        setSnackbar({ visible: true, message: '实例已更新' });
      } else {
        await addInstance(config);
        setSnackbar({ visible: true, message: '实例已添加' });
      }

      setTimeout(() => navigation.goBack(), 500);
    } catch {
      setSnackbar({ visible: true, message: '保存失败' });
    }
    setSaving(false);
  };

  return (
    <>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title={isEditing ? '编辑实例' : '添加实例'} />
        <Appbar.Action icon="check" onPress={handleSave} />
      </Appbar.Header>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={{ marginBottom: 12 }}>
            <TextInput
              label="名称"
              value={name}
              onChangeText={setName}
              mode="outlined"
              error={!!errors.name}
              style={styles.input}
            />
            {errors.name && <Text style={{ color: '#f44336', fontSize: 12, marginTop: 4, marginLeft: 4 }}>{errors.name}</Text>}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 2 }}>
              <TextInput
                label="地址"
                value={host}
                onChangeText={setHost}
                mode="outlined"
                error={!!errors.host}
                style={styles.input}
              />
              {errors.host && <Text style={{ color: '#f44336', fontSize: 12, marginTop: 4, marginLeft: 4 }}>{errors.host}</Text>}
            </View>
            <View style={{ width: 8 }} />
            <View style={{ flex: 1 }}>
              <TextInput
                label="端口"
                value={port}
                onChangeText={setPort}
                mode="outlined"
                keyboardType="numeric"
                error={!!errors.port}
                style={styles.input}
              />
              {errors.port && <Text style={{ color: '#f44336', fontSize: 12, marginTop: 4, marginLeft: 4 }}>{errors.port}</Text>}
            </View>
          </View>

          <AuthTokenInput
            value={token}
            onChange={setToken}
            error={errors.token}
          />

          <TextInput
            label="分组（可选）"
            value={group}
            onChangeText={setGroup}
            mode="outlined"
            placeholder="如：家庭、公司"
            style={styles.input}
          />

          <View style={styles.row}>
            <Chip
              mode={useHttps ? 'flat' : 'outlined'}
              selected={useHttps}
              onPress={() => setUseHttps(!useHttps)}
              icon={useHttps ? 'lock' : 'lock-open'}
            >
              {useHttps ? 'HTTPS/WSS' : 'HTTP/WS'}
            </Chip>
          </View>

          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={saving}
            style={styles.saveButton}
          >
            {isEditing ? '保存修改' : '添加实例'}
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ ...snackbar, visible: false })}
        duration={2000}
      >
        {snackbar.message}
      </Snackbar>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 16, paddingBottom: 32 },
  input: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  saveButton: { marginTop: 8, paddingVertical: 6 },
});
