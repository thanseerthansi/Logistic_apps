import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import { getUserData, DriverUserData } from '../../src/lib/auth-storage';
import { Trip } from '../../src/types';
import { startDriverLocationTracking } from '../../src/lib/location-service';
import { Feather } from '@expo/vector-icons';

export default function MyTripsTab() {
  const router = useRouter();
  const [driver, setDriver] = useState<DriverUserData | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTrips = async () => {
    try {
      const userData = await getUserData();
      setDriver(userData);

      const res = await api.get('/trips');
      setTrips(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTrips();
  };

  const handleStartTrip = async (trip: Trip) => {
    try {
      // 1. Update trip status in backend to IN_PROGRESS
      await api.patch(`/trips/${trip.id}/status`, { status: 'IN_PROGRESS' });

      // 2. Start active GPS location tracking service
      if (driver?.driverId) {
        await startDriverLocationTracking(driver.driverId);
      }

      // 3. Navigate to Active Route tab
      router.push('/(tabs)/route');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to start trip.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header Banner */}
      <View style={styles.headerCard}>
        <View style={styles.driverInfoRow}>
          <View style={styles.avatarBox}>
            <Text style={styles.avatarText}>{driver?.name ? driver.name.slice(0, 2).toUpperCase() : 'DR'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.driverName}>{driver?.name || 'Driver Console'}</Text>
            <Text style={styles.licenseText}>License: {driver?.licenseNumber || 'Verified'}</Text>
          </View>
        </View>
      </View>

      {/* Verification Notice Banner */}
      {driver?.status === 'PENDING_VERIFICATION' ? (
        <View style={styles.verificationBanner}>
          <Feather name="shield-off" size={20} color="#f59e0b" style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.verifTitle}>Account Under Admin Verification</Text>
            <Text style={styles.verifSub}>
              Your driver credentials and registered truck are under review by dispatch. You will be able to receive trip assignments as soon as verification completes.
            </Text>
          </View>
        </View>
      ) : null}

      {/* Trips Roster List */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Assigned Trips ({trips.length})</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#10b981" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Feather name="truck" size={36} color="#475569" />
              <Text style={styles.emptyText}>No active or planned trips assigned.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.tripCard}>
              <View style={styles.cardHeader}>
                <View style={styles.tripBadge}>
                  <Text style={styles.tripNum}>{item.tripNumber}</Text>
                </View>
                <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
                  <Text style={[styles.statusText, getStatusTextStyle(item.status)]}>{item.status}</Text>
                </View>
              </View>

              <View style={styles.vehicleRow}>
                <Feather name="truck" size={16} color="#10b981" style={{ marginRight: 8 }} />
                <Text style={styles.vehicleText}>
                  Vehicle: {item.vehicle.plateNumber} ({item.vehicle.type})
                </Text>
              </View>

              <View style={styles.stopsSummary}>
                <Text style={styles.stopsCountText}>Sequence: {item.stops.length} Ordered Manifest Stops</Text>
                {item.stops.map((s, idx) => (
                  <Text key={s.id} style={styles.stopLine}>
                    {idx + 1}. [{s.stopType}] {s.stopType === 'PICKUP' ? s.shipmentOrder.pickupWarehouse?.name : s.shipmentOrder.dropoffAddress?.label}
                  </Text>
                ))}
              </View>

              <View style={styles.cardFooter}>
                {item.status === 'PLANNED' ? (
                  <TouchableOpacity
                    style={styles.startButton}
                    onPress={() => handleStartTrip(item)}
                    activeOpacity={0.85}
                  >
                    <Feather name="play" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.startButtonText}>Start Trip & Launch Route</Text>
                  </TouchableOpacity>
                ) : item.status === 'IN_PROGRESS' ? (
                  <TouchableOpacity
                    style={styles.resumeButton}
                    onPress={() => router.push('/(tabs)/route')}
                    activeOpacity={0.85}
                  >
                    <Feather name="navigation" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.startButtonText}>Resume In-Progress Route</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.completedNote}>Trip Successfully Completed</Text>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

function getStatusStyle(status: string) {
  if (['COMPLETED'].includes(status)) return { backgroundColor: 'rgba(16, 185, 129, 0.15)' };
  if (['IN_PROGRESS'].includes(status)) return { backgroundColor: 'rgba(59, 130, 246, 0.15)' };
  return { backgroundColor: 'rgba(245, 158, 11, 0.15)' };
}

function getStatusTextStyle(status: string) {
  if (['COMPLETED'].includes(status)) return { color: '#10b981' };
  if (['IN_PROGRESS'].includes(status)) return { color: '#3b82f6' };
  return { color: '#f59e0b' };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  headerCard: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, margin: 16, marginBottom: 8, borderWidth: 1, borderColor: '#1e293b' },
  driverInfoRow: { flexDirection: 'row', alignItems: 'center' },
  avatarBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  driverName: { color: '#ffffff', fontSize: 17, fontWeight: '800' },
  licenseText: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  verifTitle: { color: '#f59e0b', fontSize: 13, fontWeight: '800' },
  verifSub: { color: '#cbd5e1', fontSize: 11, marginTop: 2, lineHeight: 16 },
  sectionRow: { paddingHorizontal: 16, marginVertical: 8 },
  sectionTitle: { color: '#f8fafc', fontSize: 15, fontWeight: '800' },
  listContent: { paddingHorizontal: 16, paddingBottom: 40 },
  tripCard: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1e293b', marginBottom: 14 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  tripBadge: { backgroundColor: '#090d16', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#1e293b' },
  tripNum: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800' },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  vehicleText: { color: '#e2e8f0', fontSize: 13, fontWeight: '700' },
  stopsSummary: { backgroundColor: '#090d16', borderRadius: 12, padding: 12, marginVertical: 6 },
  stopsCountText: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  stopLine: { color: '#cbd5e1', fontSize: 12, marginVertical: 2, fontWeight: '600' },
  cardFooter: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#1e293b' },
  startButton: { backgroundColor: '#10b981', height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  resumeButton: { backgroundColor: '#2563eb', height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  startButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  completedNote: { color: '#10b981', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  emptyBox: { backgroundColor: '#131b2e', borderRadius: 20, padding: 40, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  emptyText: { color: '#64748b', fontSize: 13, marginTop: 10 },
});
