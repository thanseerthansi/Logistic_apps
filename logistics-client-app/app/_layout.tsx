import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { getAccessToken } from '../src/lib/auth-storage';

export default function RootLayout() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    async function checkAuth() {
      try {
        const token = await getAccessToken();
        setIsAuthenticated(!!token);
      } catch {
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    }
    checkAuth();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const publicRoutes = ['login', 'register'];
    const inAuthGroup = publicRoutes.includes(segments[0]);

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="addresses"
          options={{
            headerShown: true,
            headerTitle: 'Saved Address Book',
            headerStyle: { backgroundColor: '#0f172a' },
            headerTintColor: '#ffffff',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen
          name="book-shipment"
          options={{
            headerShown: true,
            headerTitle: 'Book Freight Pickup',
            headerStyle: { backgroundColor: '#0f172a' },
            headerTintColor: '#ffffff',
            headerBackTitle: 'Back',
          }}
        />
        <Stack.Screen
          name="shipment-detail"
          options={{
            headerShown: true,
            headerTitle: 'Shipment Tracking',
            headerStyle: { backgroundColor: '#0f172a' },
            headerTintColor: '#ffffff',
            headerBackTitle: 'Back',
          }}
        />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
