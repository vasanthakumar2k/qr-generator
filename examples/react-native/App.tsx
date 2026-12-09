import { useState } from 'react';
import { SafeAreaView, ScrollView, Text, TextInput, View } from 'react-native';
import { QRCode } from '@akvasanthakumar/qr-generator'; // or '@akvasanthakumar/qr-generator/native' to be explicit

export default function App() {
  const [password, setPassword] = useState('Office@123');
  const [error, setError] = useState<string>();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
        <Text style={{ fontSize: 22, fontWeight: '600' }}>qr-generator</Text>

        <QRCode type="json" data={{ id: 101, name: 'Vasanth' }} width={250} height={250} />

        <View>
          <Text>Wi-Fi password</Text>
          <TextInput value={password} onChangeText={setPassword} style={{ borderWidth: 1, padding: 8, marginVertical: 8 }} />
          <QRCode
            type="wifi"
            data={{ ssid: 'Office_WiFi', password, security: 'WPA' }}
            width={220}
            onError={(e) => setError(e.message)} // for example while the password is shorter than 8 characters
          />
        </View>

        <QRCode
          type="text"
          data="https://example.com/a-reasonably-long-address-so-the-code-has-room-for-a-logo?x=1"
          width={260}
          logo={{ src: 'https://example.com/logo.png', width: 44, backgroundColor: '#ffffff' }}
        />

        {error && <Text accessibilityRole="alert">{error}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
