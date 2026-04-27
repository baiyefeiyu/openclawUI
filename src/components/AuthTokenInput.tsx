/** Token 安全输入组件 */
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { TextInput } from 'react-native-paper';

interface Props {
  value: string;
  onChange: (text: string) => void;
  error?: string;
}

export function AuthTokenInput({ value, onChange, error }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={{ marginBottom: 12 }}>
      <TextInput
        label="Gateway Token"
        value={value}
        onChangeText={onChange}
        secureTextEntry={!visible}
        mode="outlined"
        error={!!error}
        right={
          <TextInput.Icon
            icon={visible ? 'eye-off' : 'eye'}
            onPress={() => setVisible(!visible)}
          />
        }
      />
      {error && <Text style={{ color: '#f44336', fontSize: 12, marginTop: 4, marginLeft: 4 }}>{error}</Text>}
    </View>
  );
}
