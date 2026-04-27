/** 实例卡片组件 */
import React from 'react';
import { Card, Text, IconButton, TouchableRipple, Badge } from 'react-native-paper';
import { InstanceConfig, InstanceStatus } from '../api/types';

interface Props {
  instance: InstanceConfig;
  status?: InstanceStatus;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function InstanceCard({ instance, status, onPress, onEdit, onDelete }: Props) {
  const isOnline = status?.online ?? false;

  return (
    <Card style={{ marginHorizontal: 12, marginVertical: 6 }}>
      <TouchableRipple onPress={onPress}>
        <Card.Content style={{ paddingVertical: 12 }}>
          <Card.Title
            title={instance.name}
            subtitle={`${instance.host}:${instance.port}${instance.group ? ` · ${instance.group}` : ''}`}
            left={() => (
              <Badge
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  marginTop: 10,
                  marginRight: 4,
                  backgroundColor: isOnline ? '#4caf50' : '#f44336',
                }}
              />
            )}
            right={() => (
              <>
                <IconButton
                  icon="pencil"
                  size={20}
                  onPress={onEdit}
                />
                <IconButton
                  icon="delete"
                  size={20}
                  iconColor="#f44336"
                  onPress={onDelete}
                />
              </>
            )}
          />
          {status?.error && (
            <Text variant="bodySmall" style={{ color: '#f44336', marginTop: 4 }}>
              {status.error}
            </Text>
          )}
        </Card.Content>
      </TouchableRipple>
    </Card>
  );
}
