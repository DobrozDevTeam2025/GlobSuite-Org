import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Surface, Divider } from 'react-native-paper';
import { mobileApiClient } from '../../services/api';

export default function MobileDistributionScreen() {
  const [treeData, setTreeData] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTree = async () => {
    try {
      const res = await mobileApiClient.get('/companies/tree/');
      setTreeData(res.data.tree || []);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, []);

  const renderItem = (node: any, depth = 0) => (
    <View key={node.id} style={{ marginLeft: depth * 16, marginBottom: 10 }}>
      <Surface style={styles.nodeCard} elevation={1}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="titleSmall" style={{ color: '#FFF', fontWeight: '700' }}>
            {node.name}
          </Text>
          <Text variant="labelSmall" style={styles.tierPill}>
            L{node.distribution_level}
          </Text>
        </View>
        <Text variant="bodySmall" style={{ color: '#94A3B8', marginTop: 2 }}>
          {node.company_type_name} • {node.active_licenses} Active Licenses
        </Text>
      </Surface>
      {node.children && node.children.map((ch: any) => renderItem(ch, depth + 1))}
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTree(); }} tintColor="#2563EB" />}
    >
      <Text variant="titleMedium" style={styles.heading}>
        Distribution Hierarchy Topology
      </Text>
      <Text variant="bodySmall" style={styles.subheading}>
        Downstream multi-tier partner network and authorized branches.
      </Text>

      <View style={{ marginTop: 12 }}>
        {treeData.map(rootNode => renderItem(rootNode, 0))}
      </View>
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
  },
  heading: {
    color: '#FFF',
    fontWeight: '800',
  },
  subheading: {
    color: '#94A3B8',
    marginBottom: 8,
  },
  nodeCard: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#162235',
  },
  tierPill: {
    backgroundColor: '#2563EB',
    color: '#FFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    fontWeight: '800',
  },
});

