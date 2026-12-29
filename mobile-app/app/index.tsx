import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { MobileSecureStorage } from '../services/secureStore';

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      const token = await MobileSecureStorage.getAccessToken();
      if (token) {
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    }
    checkAuth();
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#2563EB" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#142B4A',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

