import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Surface, Button, Avatar } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { MobileSecureStorage } from '../../services/secureStore';
import { mobileApiClient } from '../../services/api';

export default function MobileProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    mobileApiClient.get('/auth/me/')
      .then(res => setUser(res.data.user))
      .catch(console.error);
  }, []);

  const handleLogout = async () => {
    await MobileSecureStorage.clearTokens();
    router.replace('/login');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Surface style={styles.profileHeader} elevation={1}>
        <Avatar.Text
          size={64}
          label={user?.username?.[0]?.toUpperCase() || 'U'}
          style={{ backgroundColor: '#2563EB' }}
        />
        <Text variant="titleMedium" style={{ color: '#FFF', fontWeight: '800', marginTop: 12 }}>
          {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username}
        </Text>
        <Text variant="bodySmall" style={{ color: '#94A3B8' }}>
          {user?.email}
        </Text>
        <Text variant="labelSmall" style={{ color: '#38BDF8', marginTop: 4, fontWeight: '700' }}>
          {user?.platform_role || user?.company_role || 'Enterprise User'}
        </Text>
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <Text variant="titleSmall" style={{ color: '#FFF', fontWeight: '700', marginBottom: 12 }}>
          Security & Identity
        </Text>
        <Text variant="bodySmall" style={{ color: '#94A3B8' }}>
          JWT Bearer Session: Authenticated & Rotated
        </Text>
        <Text variant="bodySmall" style={{ color: '#94A3B8', marginTop: 6 }}>
          MFA Status: {user?.mfa_enabled ? 'Enabled' : 'Standard'}
        </Text>
        <Text variant="bodySmall" style={{ color: '#94A3B8', marginTop: 6 }}>
          Local Keystore: AES-256 Encrypted via SecureStore
        </Text>
      </Surface>

      <Button
        mode="contained"
        onPress={handleLogout}
        style={{ backgroundColor: '#DC2626', marginTop: 12, borderRadius: 10 }}
      >
        Sign Out of Mobile App
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1220',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  profileHeader: {
    padding: 24,
    borderRadius: 14,
    backgroundColor: '#162235',
    alignItems: 'center',
  },
  card: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#162235',
  },
});

