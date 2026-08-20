import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import { ShipmentOrder } from '../../src/types';
import { Feather } from '@expo/vector-icons';

type FilterType = 'ALL' | 'PENDING' | 'ACTIVE' | 'DELIVERED';

export default function ShipmentsTab() {
  const router = useRouter();
  const [shipments, setShipments] = useState<ShipmentOrder[]>([]);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchShipments = async () => {
    try {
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
    fetchShipments();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchShipments();
  };

  const filteredShipments = shipments.filter((item) => {
    if (filter === 'PENDING') return item.status === 'PENDING';
    if (filter === 'ACTIVE')
      return ['ASSIGNED', 'ARRIVED_AT_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'ARRIVED_AT_DESTINATION'].includes(
        item.status,
      );
    if (filter === 'DELIVERED') return item.status === 'DELIVERED';
    return true;
  });

  return (
    <View style={styles.container}>
      {/* Filter Segment Controls */}
      <View style={styles.filterContainer}>
        {(['ALL', 'PENDING', 'ACTIVE', 'DELIVERED'] as FilterType[]).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color="#3b82f6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredShipments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Feather name="inbox" size={32} color="#475569" />
              <Text style={styles.emptyText}>No shipments found for this status.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push({ pathname: '/shipment-detail', params: { id: item.id } })}
              activeOpacity={0.7}
            >
              <View style={styles.cardHeader}>
                <View style={styles.refBox}>
                  <Feather name="box" size={14} color="#3b82f6" style={{ marginRight: 6 }} />
                  <Text style={styles.refCode}>{item.orderRefNumber}</Text>
                </View>
                <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
                  <Text style={[styles.statusText, getStatusTextStyle(item.status)]}>{item.status}</Text>
                </View>
              </View>

              <Text style={styles.goodsText}>{item.goodsDescription}</Text>

              <View style={styles.routeBox}>
                <Text style={styles.locationText}>📍 {item.pickupWarehouse.name}</Text>
                <Text style={styles.arrowText}>↓</Text>
                <Text style={styles.locationText}>🏁 {item.dropoffAddress.label}</Text>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.weightText}>{item.weightKg} kg • {item.volumeM3} m³</Text>
                <Text style={styles.priceText}>${Number(item.estimatedPrice).toFixed(2)}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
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
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    padding: 6,
    margin: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  filterTabActive: {
    backgroundColor: '#2563eb',
  },
  filterTabText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refBox: {
    flexDirection: 'row',
    alignItems: 'center',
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
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  routeBox: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 10,
    marginVertical: 6,
  },
  locationText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  arrowText: {
    color: '#64748b',
    fontSize: 10,
    marginVertical: 2,
    paddingLeft: 4,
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
  weightText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  priceText: {
    color: '#3b82f6',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyBox: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 8,
  },
});
