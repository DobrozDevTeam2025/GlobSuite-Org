import React from 'react';
import { Tabs } from 'expo-router';
import { useTheme } from 'react-native-paper';

export default function TabLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: '#142B4A',
        },
        headerTintColor: '#FFFFFF',
        tabBarStyle: {
          backgroundColor: '#142B4A',
          borderTopColor: '#1E3A5F',
        },
        tabBarActiveTintColor: '#38BDF8',
        tabBarInactiveTintColor: '#94A3B8',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="distribution"
        options={{
          title: 'Network',
        }}
      />
      <Tabs.Screen
        name="licenses"
        options={{
          title: 'Licenses',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
        }}
      />
    </Tabs>
  );
}

