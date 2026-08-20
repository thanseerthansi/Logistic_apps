import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { api } from '../../src/lib/api';
import { Invoice } from '../../src/types';
import { Feather } from '@expo/vector-icons';

export default function InvoicesTab() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInvoices = async () => {
    try {
      const res = await api.get('/invoices');
      setInvoices(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchInvoices();
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator color="#3b82f6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Feather name="file-text" size={32} color="#475569" />
              <Text style={styles.emptyText}>No invoices generated yet.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.invBox}>
                  <Feather name="file-text" size={14} color="#3b82f6" style={{ marginRight: 6 }} />
                  <Text style={styles.invNumber}>{item.invoiceNumber}</Text>
                </View>
                <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
                  <Text style={[styles.statusText, getStatusTextStyle(item.status)]}>{item.status}</Text>
                </View>
              </View>

              <Text style={styles.periodText}>
                Period: {new Date(item.periodStart).toLocaleDateString()} - {new Date(item.periodEnd).toLocaleDateString()}
              </Text>
              <Text style={styles.dueDateText}>
                Due Date: {new Date(item.dueDate).toLocaleDateString()}
              </Text>

              <View style={styles.cardFooter}>
                <Text style={styles.breakdownText}>Subtotal: ${Number(item.subtotal).toFixed(2)} + Tax</Text>
                <Text style={styles.totalText}>${Number(item.total).toFixed(2)}</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

function getStatusStyle(status: string) {
  if (['PAID'].includes(status)) return { backgroundColor: 'rgba(16, 185, 129, 0.15)' };
  if (['SENT', 'DRAFT'].includes(status)) return { backgroundColor: 'rgba(59, 130, 246, 0.15)' };
  return { backgroundColor: 'rgba(239, 68, 68, 0.15)' };
}

function getStatusTextStyle(status: string) {
  if (['PAID'].includes(status)) return { color: '#10b981' };
  if (['SENT', 'DRAFT'].includes(status)) return { color: '#3b82f6' };
  return { color: '#ef4444' };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  listContent: {
    padding: 16,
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
  invBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  invNumber: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '800',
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
  periodText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  dueDateText: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  breakdownText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  totalText: {
    color: '#ffffff',
    fontSize: 18,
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
