import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, Surface } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { mobileApiClient } from '../services/api';
import { MobileSecureStorage } from '../services/secureStore';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@globsuite.io');
  const [password, setPassword] = useState('Admin@123456');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const res = await mobileApiClient.post('/auth/login/', {
        username_or_email: email,
        password: password,
      });

      if (res.data.status === 'success') {
        await MobileSecureStorage.saveTokens(res.data.access, res.data.refresh);
        await MobileSecureStorage.saveUserProfile(res.data.user);
        router.replace('/(tabs)');
      } else {
        Alert.alert('Login Failed', res.data.message || 'Check credentials.');
      }
    } catch (err: any) {
      Alert.alert(
        'Authentication Error',
        err.response?.data?.message || 'Invalid username or password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const setFastDemo = (userEmail: string, pass: string) => {
    setEmail(userEmail);
    setPassword(pass);
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Surface style={styles.logoBadge} elevation={2}>
          <Text style={styles.logoText}>GS</Text>
        </Surface>
        <Text variant="headlineMedium" style={styles.title}>
          GlobSuite
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Enterprise SaaS Distribution & Licensing
        </Text>
      </View>

      <Surface style={styles.card} elevation={1}>
        <TextInput
          label="Email or Username"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
          style={styles.input}
          autoCapitalize="none"
        />

        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          mode="outlined"
          style={styles.input}
        />

        <Button
          mode="contained"
          onPress={handleLogin}
          loading={loading}
          disabled={loading}
          style={styles.loginBtn}
          contentStyle={{ paddingVertical: 6 }}
        >
          Sign In
        </Button>

        <View style={styles.demoSection}>
          <Text variant="labelSmall" style={styles.demoLabel}>
            DEMO ACCOUNTS:
          </Text>
          <View style={styles.demoRow}>
            <Button
              mode="outlined"
              compact
              onPress={() => setFastDemo('admin@globsuite.io', 'Admin@123456')}
              style={styles.demoBtn}
            >
              Super Admin
            </Button>
            <Button
              mode="outlined"
              compact
              onPress={() => setFastDemo('admin@transasia-logistics.com', 'Distributor@123')}
              style={styles.demoBtn}
            >
              Master Dist
            </Button>
          </View>
          <View style={styles.demoRow}>
            <Button
              mode="outlined"
              compact
              onPress={() => setFastDemo('admin@bharatfreight.in', 'Distributor@123')}
              style={styles.demoBtn}
            >
              Regional Dist
            </Button>
            <Button
              mode="outlined"
              compact
              onPress={() => setFastDemo('admin@apexexpress.in', 'Customer@123')}
              style={styles.demoBtn}
            >
              End Customer
            </Button>
          </View>
        </View>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    backgroundColor: '#0B1220',
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 24,
  },
  title: {
    color: '#FFF',
    fontWeight: '800',
  },
  subtitle: {
    color: '#94A3B8',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#162235',
    borderRadius: 16,
    padding: 24,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#0B1220',
  },
  loginBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    marginTop: 8,
  },
  demoSection: {
    marginTop: 24,
    borderTopWidth: 1,
    borderColor: '#29384D',
    paddingTop: 16,
  },
  demoLabel: {
    color: '#94A3B8',
    marginBottom: 10,
    fontWeight: '700',
  },
  demoRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  demoBtn: {
    flex: 1,
    borderColor: '#29384D',
  },
});

