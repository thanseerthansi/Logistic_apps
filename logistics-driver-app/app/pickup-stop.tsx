import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../src/lib/api';
import { TripStop } from '../src/types';
import { Feather } from '@expo/vector-icons';

export default function PickupStopScreen() {
  const router = useRouter();
  const { stopId } = useLocalSearchParams<{ stopId: string }>();
  const [stop, setStop] = useState<TripStop | null>(null);
  const [packageChecked, setPackageChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function loadStop() {
      if (!stopId) return;
      try {
        const res = await api.get('/trips');
        for (const trip of res.data) {
          const found = trip.stops.find((s: TripStop) => s.id === stopId);
          if (found) {
            setStop(found);
            break;
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadStop();
  }, [stopId]);

  const handleMarkArrived = async () => {
    if (!stopId) return;
    setUpdating(true);
    try {
      await api.patch(`/pod/stop/${stopId}/status`, { status: 'ARRIVED' });
      Alert.alert('Arrived', 'Warehouse marked as ARRIVED.');
      if (stop) setStop({ ...stop, status: 'ARRIVED' });
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmPickup = async () => {
    if (!stopId) return;
    if (!packageChecked) {
      Alert.alert('Checklist Required', 'Please verify package count checklist before confirming loading.');
      return;
    }

    setUpdating(true);
    try {
      await api.patch(`/pod/stop/${stopId}/status`, { status: 'COMPLETED' });
      Alert.alert('Pickup Complete! 📦', 'Cargo verified and loaded onto vehicle.', [
        { text: 'Continue Route', onPress: () => router.replace('/(tabs)/route') },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to confirm pickup.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color="#10b981" size="large" />
      </View>
    );
  }

  if (!stop) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.errorText}>Stop details not found.</Text>
      </View>
    );
  }

  const warehouse = stop.shipmentOrder.pickupWarehouse;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Warehouse Hub Info Card */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Feather name="map-pin" size={20} color="#10b981" style={{ marginRight: 8 }} />
          <Text style={styles.warehouseName}>{warehouse?.name}</Text>
        </View>
        <Text style={styles.addressText}>{warehouse?.address}</Text>
        <Text style={styles.contactText}>Manager: {warehouse?.contactPerson} ({warehouse?.contactPhone})</Text>
      </View>

      {/* Cargo Manifest Verification Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Cargo Manifest & Package Count Checklist</Text>
        <Text style={styles.orderRef}>Order Ref: {stop.shipmentOrder.orderRefNumber}</Text>
        <Text style={styles.goodsDesc}>{stop.shipmentOrder.goodsDescription}</Text>

        <View style={styles.specsRow}>
          <Text style={styles.specPill}>Weight: {stop.shipmentOrder.weightKg} kg</Text>
          <Text style={styles.specPill}>Volume: {stop.shipmentOrder.volumeM3} m³</Text>
        </View>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setPackageChecked(!packageChecked)}
          activeOpacity={0.8}
        >
          <View style={[styles.checkbox, packageChecked && styles.checkboxChecked]}>
            {packageChecked && <Feather name="check" size={14} color="#ffffff" />}
          </View>
          <Text style={styles.checkboxLabel}>
            Verified {stop.shipmentOrder.packageCount} {stop.shipmentOrder.packageType} package count loaded & secured.
          </Text>
        </TouchableOpacity>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsBox}>
        {stop.status !== 'ARRIVED' && stop.status !== 'COMPLETED' && (
          <TouchableOpacity
            style={styles.arrivedBtn}
            onPress={handleMarkArrived}
            disabled={updating}
          >
            <Text style={styles.btnText}>Mark Arrived at Warehouse</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.confirmBtn, (!packageChecked || updating) && { opacity: 0.5 }]}
          onPress={handleConfirmPickup}
          disabled={!packageChecked || updating}
        >
          <Text style={styles.btnText}>Confirm Cargo Loaded & Complete Pickup →</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  content: { padding: 16, paddingBottom: 40 },
  centerBox: { flex: 1, backgroundColor: '#090d16', alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#ef4444', fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1e293b', marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  warehouseName: { color: '#ffffff', fontSize: 16, fontWeight: '800', flex: 1 },
  addressText: { color: '#cbd5e1', fontSize: 12, marginTop: 2 },
  contactText: { color: '#94a3b8', fontSize: 11, marginTop: 4 },
  cardTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '800', marginBottom: 8 },
  orderRef: { color: '#3b82f6', fontSize: 12, fontWeight: '800', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  goodsDesc: { color: '#ffffff', fontSize: 14, fontWeight: '700', marginTop: 4 },
  specsRow: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  specPill: { backgroundColor: '#090d16', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#090d16', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#1e293b', marginTop: 6 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#64748b', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  checkboxChecked: { backgroundColor: '#10b981', borderColor: '#10b981' },
  checkboxLabel: { color: '#ffffff', fontSize: 12, fontWeight: '700', flex: 1 },
  actionsBox: { gap: 10, marginTop: 10 },
  arrivedBtn: { backgroundColor: '#3b82f6', height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  confirmBtn: { backgroundColor: '#10b981', height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
