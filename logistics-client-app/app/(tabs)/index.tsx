import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import { getUserData, ClientUserData } from '../../src/lib/auth-storage';
import { ShipmentOrder } from '../../src/types';
import { Feather } from '@expo/vector-icons';

export default function HomeTab() {
  const router = useRouter();
  const [user, setUser] = useState<ClientUserData | null>(null);
  const [shipments, setShipments] = useState<ShipmentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const uData = await getUserData();
      setUser(uData);

      const res = await api.get('/shipments');
      setShipments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const pendingCount = shipments.filter((s) => s.status === 'PENDING').length;
  const activeCount = shipments.filter((s) =>
    ['ASSIGNED', 'ARRIVED_AT_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'ARRIVED_AT_DESTINATION'].includes(s.status),
  ).length;
  const deliveredCount = shipments.filter((s) => s.status === 'DELIVERED').length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
    >
      {/* Welcome Banner */}
      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeSub}>B2B Logistics Portal</Text>
        <Text style={styles.companyTitle}>{user?.companyName || 'Acme Industrial'}</Text>
        <Text style={styles.contactEmail}>{user?.email || 'shipping@client.com'}</Text>

        {/* CTA Button */}
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => router.push('/book-shipment')}
          activeOpacity={0.85}
        >
          <Feather name="plus-circle" size={20} color="#ffffff" style={{ marginRight: 8 }} />
          <Text style={styles.ctaButtonText}>Book New Freight Pickup</Text>
        </TouchableOpacity>
      </View>

      {/* Metrics Row */}
      <Text style={styles.sectionHeader}>Shipment Status Overview</Text>
      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { borderColor: '#f59e0b' }]}>
          <Text style={[styles.metricValue, { color: '#f59e0b' }]}>{pendingCount}</Text>
          <Text style={styles.metricLabel}>Pending Dispatch</Text>
        </View>

        <View style={[styles.metricCard, { borderColor: '#3b82f6' }]}>
          <Text style={[styles.metricValue, { color: '#3b82f6' }]}>{activeCount}</Text>
          <Text style={styles.metricLabel}>In-Transit Active</Text>
        </View>

        <View style={[styles.metricCard, { borderColor: '#10b981' }]}>
          <Text style={[styles.metricValue, { color: '#10b981' }]}>{deliveredCount}</Text>
          <Text style={styles.metricLabel}>Delivered</Text>
        </View>
      </View>

      {/* Recent Activity List */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionHeader}>Recent Shipments</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/shipments')}>
          <Text style={styles.viewAllText}>View All →</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#3b82f6" style={{ marginVertical: 20 }} />
      ) : shipments.length === 0 ? (
        <View style={styles.emptyBox}>
          <Feather name="package" size={32} color="#475569" />
          <Text style={styles.emptyText}>No shipments booked yet.</Text>
        </View>
      ) : (
        shipments.slice(0, 4).map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.shipmentCard}
            onPress={() => router.push({ pathname: '/shipment-detail', params: { id: item.id } })}
            activeOpacity={0.7}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.refCode}>{item.orderRefNumber}</Text>
              <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
                <Text style={[styles.statusText, getStatusTextStyle(item.status)]}>{item.status}</Text>
              </View>
            </View>

            <Text style={styles.goodsText}>{item.goodsDescription}</Text>
            <Text style={styles.routeText}>
              {item.pickupWarehouse.name} → {item.dropoffAddress.label}
            </Text>

            <View style={styles.cardFooter}>
              <Text style={styles.specsText}>{item.weightKg} kg • ${Number(item.estimatedPrice).toFixed(2)}</Text>
              <Feather name="chevron-right" size={18} color="#94a3b8" />
            </View>
          </TouchableOpacity>
        ))
      )}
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
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  welcomeCard: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  welcomeSub: {
    color: '#3b82f6',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  companyTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  contactEmail: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  ctaButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    height: 46,
    marginTop: 16,
  },
  ctaButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeader: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  viewAllText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  emptyBox: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 8,
  },
  shipmentCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  refCode: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  goodsText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '600',
  },
  routeText: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  specsText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '700',
  },
});
