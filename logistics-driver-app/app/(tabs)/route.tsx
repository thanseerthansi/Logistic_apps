import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import { Trip, TripStop } from '../../src/types';
import { Feather } from '@expo/vector-icons';

export default function ActiveRouteTab() {
  const router = useRouter();
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchActiveRoute = async () => {
    setLoading(true);
    try {
      const res = await api.get('/trips', { params: { status: 'IN_PROGRESS' } });
      if (res.data.length > 0) {
        setActiveTrip(res.data[0]);
      } else {
        // Fallback check planned trips
        const plannedRes = await api.get('/trips', { params: { status: 'PLANNED' } });
        if (plannedRes.data.length > 0) setActiveTrip(plannedRes.data[0]);
        else setActiveTrip(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveRoute();
  }, []);

  const openTurnByTurnNavigation = (lat?: number, lng?: number, addressLabel?: string) => {
    if (!lat || !lng) {
      Alert.alert('GPS Error', 'No GPS coordinates available for this location.');
      return;
    }

    const scheme = Platform.OS === 'ios' ? 'maps:' : 'geo:';
    const url = Platform.OS === 'ios'
      ? `maps:?daddr=${lat},${lng}&dirflg=d`
      : `google.navigation:q=${lat},${lng}`;

    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
    });
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color="#10b981" size="large" />
      </View>
    );
  }

  if (!activeTrip) {
    return (
      <View style={styles.centerBox}>
        <Feather name="navigation" size={40} color="#475569" />
        <Text style={styles.noTripTitle}>No Active Route</Text>
        <Text style={styles.noTripSub}>Start a planned trip from "My Trips" tab to begin navigation.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Active Trip Header */}
      <View style={styles.routeHeader}>
        <View style={styles.rowBetween}>
          <Text style={styles.tripTitle}>{activeTrip.tripNumber}</Text>
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>{activeTrip.status}</Text>
          </View>
        </View>
        <Text style={styles.vehicleSub}>Assigned Plate: {activeTrip.vehicle.plateNumber}</Text>
      </View>

      <Text style={styles.sectionHeader}>Ordered Manifest Sequence ({activeTrip.stops.length} Stops)</Text>

      {/* Ordered Sequence of Stops */}
      {activeTrip.stops.map((stop) => {
        const isPickup = stop.stopType === 'PICKUP';
        const locationName = isPickup
          ? stop.shipmentOrder.pickupWarehouse?.name
          : stop.shipmentOrder.dropoffAddress?.label;
        const address = isPickup
          ? stop.shipmentOrder.pickupWarehouse?.address
          : stop.shipmentOrder.dropoffAddress?.address;
        const lat = isPickup
          ? stop.shipmentOrder.pickupWarehouse?.lat
          : stop.shipmentOrder.dropoffAddress?.lat;
        const lng = isPickup
          ? stop.shipmentOrder.pickupWarehouse?.lng
          : stop.shipmentOrder.dropoffAddress?.lng;
        const contactPerson = isPickup
          ? stop.shipmentOrder.pickupWarehouse?.contactPerson
          : stop.shipmentOrder.dropoffAddress?.contactPerson;
        const contactPhone = isPickup
          ? stop.shipmentOrder.pickupWarehouse?.contactPhone
          : stop.shipmentOrder.dropoffAddress?.contactPhone;

        return (
          <View key={stop.id} style={styles.stopCard}>
            <View style={styles.stopHeader}>
              <View style={[styles.sequenceBadge, isPickup ? styles.pickupSeq : styles.dropoffSeq]}>
                <Text style={styles.seqText}>#{stop.sequenceNo}</Text>
              </View>
              <Text style={[styles.stopTypeTag, isPickup ? { color: '#10b981' } : { color: '#3b82f6' }]}>
                {stop.stopType}
              </Text>
              <View style={styles.flexOne} />
              <View style={[styles.stopStatusBadge, getStopStatusStyle(stop.status)]}>
                <Text style={[styles.stopStatusText, getStopStatusTextStyle(stop.status)]}>{stop.status}</Text>
              </View>
            </View>

            <Text style={styles.locName}>{locationName}</Text>
            <Text style={styles.locAddress}>{address}</Text>
            <Text style={styles.contactInfo}>Contact: {contactPerson} ({contactPhone})</Text>

            <View style={styles.cargoSummary}>
              <Text style={styles.cargoText}>Order Ref: {stop.shipmentOrder.orderRefNumber}</Text>
              <Text style={styles.cargoSub}>{stop.shipmentOrder.goodsDescription} ({stop.shipmentOrder.weightKg} kg)</Text>
            </View>

            {/* Stop Action Bar */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.navButton}
                onPress={() => openTurnByTurnNavigation(lat, lng, locationName)}
                activeOpacity={0.8}
              >
                <Feather name="navigation" size={15} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.navButtonText}>Launch GPS Maps</Text>
              </TouchableOpacity>

              {stop.status !== 'COMPLETED' && stop.status !== 'FAILED' && (
                isPickup ? (
                  <TouchableOpacity
                    style={styles.pickupActionBtn}
                    onPress={() => router.push({ pathname: '/pickup-stop', params: { stopId: stop.id } })}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.actionBtnText}>Check-in Pickup →</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.dropoffActionsGroup}>
                    <TouchableOpacity
                      style={styles.podActionBtn}
                      onPress={() => router.push({ pathname: '/submit-pod', params: { stopId: stop.id } })}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.actionBtnText}>Capture POD →</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.failActionBtn}
                      onPress={() => router.push({ pathname: '/fail-stop', params: { stopId: stop.id } })}
                      activeOpacity={0.8}
                    >
                      <Feather name="x-circle" size={14} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                )
              )}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

function getStopStatusStyle(status: string) {
  if (status === 'COMPLETED') return { backgroundColor: 'rgba(16, 185, 129, 0.2)' };
  if (status === 'ARRIVED') return { backgroundColor: 'rgba(59, 130, 246, 0.2)' };
  if (status === 'FAILED') return { backgroundColor: 'rgba(239, 68, 68, 0.2)' };
  return { backgroundColor: 'rgba(245, 158, 11, 0.2)' };
}

function getStopStatusTextStyle(status: string) {
  if (status === 'COMPLETED') return { color: '#10b981' };
  if (status === 'ARRIVED') return { color: '#3b82f6' };
  if (status === 'FAILED') return { color: '#ef4444' };
  return { color: '#f59e0b' };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  content: { padding: 16, paddingBottom: 40 },
  centerBox: { flex: 1, backgroundColor: '#090d16', alignItems: 'center', justifyContent: 'center', padding: 24 },
  noTripTitle: { color: '#ffffff', fontSize: 18, fontWeight: '800', marginTop: 12 },
  noTripSub: { color: '#64748b', fontSize: 13, textAlign: 'center', marginTop: 4 },
  routeHeader: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1e293b', marginBottom: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tripTitle: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  badgePill: { backgroundColor: 'rgba(59, 130, 246, 0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: '#3b82f6', fontSize: 11, fontWeight: '800' },
  vehicleSub: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  sectionHeader: { color: '#f8fafc', fontSize: 14, fontWeight: '800', marginBottom: 12 },
  stopCard: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1e293b', marginBottom: 14 },
  stopHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sequenceBadge: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pickupSeq: { backgroundColor: '#10b981' },
  dropoffSeq: { backgroundColor: '#2563eb' },
  seqText: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
  stopTypeTag: { fontSize: 13, fontWeight: '900' },
  flexOne: { flex: 1 },
  stopStatusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  stopStatusText: { fontSize: 10, fontWeight: '800' },
  locName: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  locAddress: { color: '#cbd5e1', fontSize: 12, marginTop: 2 },
  contactInfo: { color: '#94a3b8', fontSize: 11, marginTop: 4 },
  cargoSummary: { backgroundColor: '#090d16', borderRadius: 12, padding: 10, marginVertical: 10 },
  cargoText: { color: '#3b82f6', fontSize: 11, fontWeight: '800' },
  cargoSub: { color: '#cbd5e1', fontSize: 12, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#1e293b' },
  navButton: { backgroundColor: '#334155', height: 42, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  navButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  pickupActionBtn: { flex: 1, backgroundColor: '#10b981', height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dropoffActionsGroup: { flex: 1, flexDirection: 'row', gap: 6 },
  podActionBtn: { flex: 1, backgroundColor: '#2563eb', height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  failActionBtn: { width: 42, height: 42, backgroundColor: 'rgba(239, 68, 68, 0.15)', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)' },
  actionBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
});
