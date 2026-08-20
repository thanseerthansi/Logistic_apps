import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../src/lib/api';
import { ShipmentOrder } from '../src/types';
import { Feather } from '@expo/vector-icons';

export default function ShipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [shipment, setShipment] = useState<ShipmentOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDetail() {
      if (!id) return;
      try {
        const res = await api.get(`/shipments/${id}`);
        setShipment(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator color="#3b82f6" size="large" />
      </View>
    );
  }

  if (!shipment) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.errorText}>Shipment details not found.</Text>
      </View>
    );
  }

  const pod = shipment.tripStops?.find((ts) => ts.proofOfDelivery)?.proofOfDelivery;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Info */}
      <View style={styles.headerCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.refCode}>{shipment.orderRefNumber}</Text>
          <View style={[styles.statusBadge, getStatusStyle(shipment.status)]}>
            <Text style={[styles.statusText, getStatusTextStyle(shipment.status)]}>{shipment.status}</Text>
          </View>
        </View>
        <Text style={styles.goodsDesc}>{shipment.goodsDescription}</Text>
        <Text style={styles.priceTag}>Estimated Rate: ${Number(shipment.estimatedPrice).toFixed(2)}</Text>
      </View>

      {/* Manifest Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Cargo & Manifest Specs</Text>
        <View style={styles.gridRow}>
          <View style={styles.specBox}>
            <Text style={styles.specLabel}>Weight</Text>
            <Text style={styles.specVal}>{shipment.weightKg} kg</Text>
          </View>
          <View style={styles.specBox}>
            <Text style={styles.specLabel}>Volume</Text>
            <Text style={styles.specVal}>{shipment.volumeM3} m³</Text>
          </View>
          <View style={styles.specBox}>
            <Text style={styles.specLabel}>Packages</Text>
            <Text style={styles.specVal}>{shipment.packageCount} ({shipment.packageType})</Text>
          </View>
        </View>
      </View>

      {/* Locations */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pickup & Dropoff Route</Text>

        <View style={styles.locationRow}>
          <Feather name="map-pin" size={16} color="#10b981" style={{ marginRight: 10, marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.locType}>PICKUP WAREHOUSE</Text>
            <Text style={styles.locTitle}>{shipment.pickupWarehouse.name}</Text>
            <Text style={styles.locAddr}>{shipment.pickupWarehouse.address}</Text>
          </View>
        </View>

        <View style={styles.routeDivider} />

        <View style={styles.locationRow}>
          <Feather name="navigation" size={16} color="#3b82f6" style={{ marginRight: 10, marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.locType}>DROPOFF DESTINATION</Text>
            <Text style={styles.locTitle}>{shipment.dropoffAddress.label}</Text>
            <Text style={styles.locAddr}>{shipment.dropoffAddress.address}</Text>
          </View>
        </View>
      </View>

      {/* Proof of Delivery (POD) */}
      {pod && (
        <View style={[styles.card, { borderColor: '#10b981' }]}>
          <View style={styles.rowFlex}>
            <Feather name="check-circle" size={18} color="#10b981" style={{ marginRight: 8 }} />
            <Text style={[styles.cardTitle, { color: '#10b981', marginBottom: 0 }]}>Proof of Delivery (POD)</Text>
          </View>

          <View style={{ marginTop: 12 }}>
            <Text style={styles.podLabel}>Received By:</Text>
            <Text style={styles.podVal}>{pod.receiverName}</Text>
            <Text style={styles.podTime}>Delivered: {new Date(pod.capturedAt).toLocaleString()}</Text>

            {pod.signatureImage && (
              <View style={styles.sigBox}>
                <Text style={styles.podLabel}>Signature:</Text>
                <Image source={{ uri: pod.signatureImage }} style={styles.sigImg} resizeMode="contain" />
              </View>
            )}
          </View>
        </View>
      )}

      {/* Timeline Audit Logs */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status Audit Timeline</Text>
        {shipment.statusLogs?.map((log, index) => (
          <View key={log.id} style={styles.timelineItem}>
            <View style={styles.timelineDot} />
            <View style={{ flex: 1 }}>
              <Text style={styles.logStatus}>{log.status}</Text>
              <Text style={styles.logNote}>{log.note}</Text>
              <Text style={styles.logTime}>{new Date(log.timestamp).toLocaleString()}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function getStatusStyle(status: string) {
  if (['DELIVERED'].includes(status)) return { backgroundColor: 'rgba(16, 185, 129, 0.15)' };
  if (['ASSIGNED', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(status)) return { backgroundColor: 'rgba(59, 130, 246, 0.15)' };
  return { backgroundColor: 'rgba(245, 158, 11, 0.15)' };
}

function getStatusTextStyle(status: string) {
  if (['DELIVERED'].includes(status)) return { color: '#10b981' };
  if (['ASSIGNED', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(status)) return { color: '#3b82f6' };
  return { color: '#f59e0b' };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 16, paddingBottom: 40 },
  centerBox: { flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#ef4444', fontSize: 14, fontWeight: '600' },
  headerCard: { backgroundColor: '#1e293b', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#334155', marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refCode: { color: '#ffffff', fontSize: 16, fontWeight: '800', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '700' },
  goodsDesc: { color: '#cbd5e1', fontSize: 15, fontWeight: '700', marginTop: 8 },
  priceTag: { color: '#3b82f6', fontSize: 13, fontWeight: '700', marginTop: 6 },
  card: { backgroundColor: '#1e293b', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#334155', marginBottom: 14 },
  cardTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '800', marginBottom: 12 },
  gridRow: { flexDirection: 'row', gap: 10 },
  specBox: { flex: 1, backgroundColor: '#0f172a', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#334155' },
  specLabel: { color: '#64748b', fontSize: 10, fontWeight: '600' },
  specVal: { color: '#ffffff', fontSize: 12, fontWeight: '700', marginTop: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start' },
  locType: { color: '#94a3b8', fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  locTitle: { color: '#ffffff', fontSize: 13, fontWeight: '700', marginTop: 2 },
  locAddr: { color: '#cbd5e1', fontSize: 11, marginTop: 2 },
  routeDivider: { height: 1, backgroundColor: '#334155', marginVertical: 12 },
  rowFlex: { flexDirection: 'row', alignItems: 'center' },
  podLabel: { color: '#94a3b8', fontSize: 11 },
  podVal: { color: '#ffffff', fontSize: 14, fontWeight: '700', marginTop: 2 },
  podTime: { color: '#64748b', fontSize: 10, marginTop: 2 },
  sigBox: { marginTop: 10, backgroundColor: '#ffffff', padding: 8, borderRadius: 10, alignSelf: 'flex-start' },
  sigImg: { width: 140, height: 50 },
  timelineItem: { flexDirection: 'row', marginBottom: 14 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#3b82f6', marginTop: 4, marginRight: 12 },
  logStatus: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  logNote: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  logTime: { color: '#64748b', fontSize: 10, marginTop: 2 },
});
