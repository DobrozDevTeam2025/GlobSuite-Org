import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { mobileApiClient } from '../../services/api';

export default function MobileLicensesScreen() {
  const [licenses, setLicenses] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLicenses = async () => {
    try {
      const res = await mobileApiClient.get('/licenses/');
      setLicenses(res.data.results || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLicenses();
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchLicenses(); }} tintColor="#2563EB" />}
    >
      <Text variant="titleMedium" style={styles.heading}>
        Active Software Licenses
      </Text>
      <Text variant="bodySmall" style={styles.subheading}>
        Cryptographically signed module authorizations for this organization.
      </Text>

      {licenses.map(lic => (
        <Surface key={lic.id} style={styles.licCard} elevation={1}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="titleSmall" style={{ color: '#FFF', fontWeight: '700' }}>
              {lic.product_name}
            </Text>
            <Text variant="labelSmall" style={lic.status === 'active' ? styles.statusActive : styles.statusWarn}>
              {lic.status.toUpperCase()}
            </Text>
          </View>

          <Text variant="bodySmall" style={styles.keyText}>
            Key: {lic.license_key}
          </Text>

          <Text variant="bodySmall" style={{ color: '#94A3B8', marginTop: 4 }}>
            Quota: {lic.max_users} Users • {lic.max_devices} Bound Devices
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {(lic.allowed_modules || []).map((m: string) => (
              <Surface key={m} style={styles.moduleBadge}>
                <Text style={{ color: '#38BDF8', fontSize: 11, fontWeight: '700' }}>{m}</Text>
              </Surface>
            ))}
          </View>
        </Surface>
      ))}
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
    gap: 12,
  },
  heading: {
    color: '#FFF',
    fontWeight: '800',
  },
  subheading: {
    color: '#94A3B8',
    marginBottom: 4,
  },
  licCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#162235',
  },
  keyText: {
    fontFamily: 'monospace',
    color: '#38BDF8',
    marginTop: 6,
    fontWeight: '700',
  },
  statusActive: {
    backgroundColor: '#16A34A',
    color: '#FFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    fontWeight: '800',
  },
  statusWarn: {
    backgroundColor: '#D97706',
    color: '#FFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    fontWeight: '800',
  },
  moduleBadge: {
    backgroundColor: '#1E3A5F',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
});

