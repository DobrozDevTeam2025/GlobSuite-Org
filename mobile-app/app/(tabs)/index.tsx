import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Surface, Card, Button } from 'react-native-paper';
import { mobileApiClient } from '../../services/api';
import { MobileSecureStorage } from '../../services/secureStore';

export default function MobileDashboardScreen() {
  const [profile, setProfile] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = async () => {
    try {
      const meRes = await mobileApiClient.get('/auth/me/');
      setProfile(meRes.data);

      let dashEndpoint = '/reports/dashboard/customer/';
      if (meRes.data.is_platform_admin) {
        dashEndpoint = '/reports/dashboard/super-admin/';
      } else if (meRes.data.company?.distribution_level > 0) {
        dashEndpoint = '/reports/dashboard/distributor/';
      }

      const dRes = await mobileApiClient.get(dashEndpoint);
      setDashboardData(dRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  const kpis = dashboardData?.kpis || {};

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" />}
    >
      {/* User / Company Welcome Header */}
      <Surface style={styles.heroCard} elevation={2}>
        <Text variant="titleMedium" style={styles.welcomeText}>
          Welcome, {profile?.user?.first_name || profile?.user?.username || 'Partner'}
        </Text>
        <Text variant="headlineSmall" style={styles.companyTitle}>
          {profile?.company?.name || 'GlobSuite Central Authority'}
        </Text>
        <Text variant="bodySmall" style={styles.badgeText}>
          {profile?.is_platform_admin ? 'MASTER ADMIN' : `DISTRIBUTION LEVEL ${profile?.company?.distribution_level || 1}`}
        </Text>
      </Surface>

      {/* Metrics Row */}
      <View style={styles.grid}>
        <Surface style={styles.metricCard} elevation={1}>
          <Text variant="labelSmall" style={styles.metricLabel}>
            ACTIVE LICENSES
          </Text>
          <Text variant="headlineMedium" style={styles.metricValue}>
            {kpis.active_licenses || dashboardData?.active_licenses?.length || 0}
          </Text>
          <Text variant="bodySmall" style={{ color: '#16A34A', marginTop: 2 }}>
            ✓ Operational
          </Text>
        </Surface>

        <Surface style={styles.metricCard} elevation={1}>
          <Text variant="labelSmall" style={styles.metricLabel}>
            {profile?.is_platform_admin ? 'COMPANIES' : 'DOWNSTREAM'}
          </Text>
          <Text variant="headlineMedium" style={styles.metricValue}>
            {kpis.total_companies || (kpis.customers_count || 0) + (kpis.sub_distributors_count || 0) || 1}
          </Text>
          <Text variant="bodySmall" style={{ color: '#38BDF8', marginTop: 2 }}>
            Network Nodes
          </Text>
        </Surface>
      </View>

      {/* Quick Action Tiles */}
      <Text variant="titleMedium" style={styles.sectionHeading}>
        Licensed Capabilities
      </Text>

      {(profile?.licensed_modules || ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING']).map((mod: string) => (
        <Surface key={mod} style={styles.moduleItem} elevation={1}>
          <Text variant="bodyMedium" style={{ fontWeight: '700', color: '#FFF' }}>
            ✓ {mod}
          </Text>
          <Text variant="labelSmall" style={{ color: '#94A3B8' }}>
            Authorized Cloud & Mobile Access
          </Text>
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
    gap: 16,
  },
  heroCard: {
    padding: 20,
    borderRadius: 14,
    backgroundColor: '#162235',
  },
  welcomeText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  companyTitle: {
    color: '#FFF',
    fontWeight: '800',
    marginTop: 4,
  },
  badgeText: {
    color: '#38BDF8',
    fontWeight: '700',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#162235',
  },
  metricLabel: {
    color: '#94A3B8',
    fontWeight: '700',
  },
  metricValue: {
    color: '#FFF',
    fontWeight: '800',
    marginTop: 8,
  },
  sectionHeading: {
    color: '#FFF',
    fontWeight: '700',
    marginTop: 8,
  },
  moduleItem: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#162235',
    gap: 4,
  },
});

