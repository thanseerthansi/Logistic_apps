import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/lib/api';
import { getUserData } from '../src/lib/auth-storage';
import MapPickerModal from '../src/components/MapPickerModal';
import { Feather } from '@expo/vector-icons';

interface SavedAddress {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  contactPerson: string;
  contactPhone: string;
}

export default function StandaloneAddressBookScreen() {
  const router = useRouter();

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [clientId, setClientId] = useState<string>('');

  // Modal State for Add/Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);

  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(37.7749);
  const [lng, setLng] = useState(-122.4194);
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [saving, setSaving] = useState(false);

  // Map Picker State
  const [mapVisible, setMapVisible] = useState(false);

  const fetchAddresses = async () => {
    setLoading(true);
    try {
      const user = await getUserData();
      if (!user?.clientId) return;
      setClientId(user.clientId);

      const res = await api.get(`/clients/${user.clientId}/destinations`);
      setAddresses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const openAddModal = () => {
    setEditingAddress(null);
    setLabel('');
    setAddress('');
    setLat(37.7749);
    setLng(-122.4194);
    setContactPerson('');
    setContactPhone('');
    setModalVisible(true);
  };

  const openEditModal = (item: SavedAddress) => {
    setEditingAddress(item);
    setLabel(item.label);
    setAddress(item.address);
    setLat(item.lat);
    setLng(item.lng);
    setContactPerson(item.contactPerson);
    setContactPhone(item.contactPhone);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!label.trim() || !address.trim() || !contactPerson.trim() || !contactPhone.trim()) {
      Alert.alert('Please complete all required fields.');
      return;
    }

    setSaving(true);
    try {
      if (editingAddress) {
        await api.patch(`/clients/${clientId}/destinations/${editingAddress.id}`, {
          label: label.trim(),
          address: address.trim(),
          lat,
          lng,
          contactPerson: contactPerson.trim(),
          contactPhone: contactPhone.trim(),
        });
      } else {
        await api.post(`/clients/${clientId}/destinations`, {
          label: label.trim(),
          address: address.trim(),
          lat,
          lng,
          contactPerson: contactPerson.trim(),
          contactPhone: contactPhone.trim(),
        });
      }
      setModalVisible(false);
      fetchAddresses();
    } catch (err: any) {
      Alert.alert('Failed to save address. Check connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Address', 'Are you sure you want to remove this saved location?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/clients/${clientId}/destinations/${id}`);
            fetchAddresses();
          } catch (err) {
            Alert.alert('Failed to delete address.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Top Controls */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Saved Address Book</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
          <Feather name="plus" size={18} color="#ffffff" style={{ marginRight: 4 }} />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#3b82f6" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Feather name="map-pin" size={36} color="#475569" />
              <Text style={styles.emptyText}>No saved delivery addresses found.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.addressCard}>
              <View style={styles.cardTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.labelTitle}>{item.label}</Text>
                  <Text style={styles.addressSub}>{item.address}</Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => openEditModal(item)}>
                    <Feather name="edit-2" size={16} color="#3b82f6" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => handleDelete(item.id)}>
                    <Feather name="trash-2" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.cardBottomRow}>
                <Text style={styles.contactText}>
                  Contact: {item.contactPerson} ({item.contactPhone})
                </Text>
                <Text style={styles.coordsText}>
                  GPS: {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      {/* Add / Edit Address Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingAddress ? 'Edit Saved Location' : 'Add New Location'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Label / Warehouse Name *</Text>
              <TextInput
                style={styles.input}
                value={label}
                onChangeText={setLabel}
                placeholder="e.g. West Coast Distribution Hub"
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>Street Address *</Text>
                <TouchableOpacity
                  style={styles.pickMapBtn}
                  onPress={() => setMapVisible(true)}
                >
                  <Feather name="map" size={12} color="#3b82f6" style={{ marginRight: 4 }} />
                  <Text style={styles.pickMapText}>Pick on Map</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="e.g. 500 Howard St, San Francisco, CA"
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Contact Person *</Text>
              <TextInput
                style={styles.input}
                value={contactPerson}
                onChangeText={setContactPerson}
                placeholder="e.g. Dave Miller"
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Contact Phone *</Text>
              <TextInput
                style={styles.input}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="+1 (555) 000-1122"
                placeholderTextColor="#64748b"
                keyboardType="phone-pad"
              />
            </View>

            <TouchableOpacity style={styles.saveSubmitBtn} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveSubmitText}>Save Location</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Map Location Picker */}
      <MapPickerModal
        visible={mapVisible}
        title="Select Location Coordinates"
        initialLat={lat}
        initialLng={lng}
        onClose={() => setMapVisible(false)}
        onConfirm={(loc) => {
          setAddress(loc.address);
          setLat(loc.lat);
          setLng(loc.lng);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  topBar: {
    height: 60,
    backgroundColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#334155', alignItems: 'center', justifyContent: 'center' },
  pageTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2563eb', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  listContent: { padding: 16 },
  emptyBox: { backgroundColor: '#1e293b', borderRadius: 20, padding: 40, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  emptyText: { color: '#94a3b8', fontSize: 13, marginTop: 10 },
  addressCard: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#334155', marginBottom: 12 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  labelTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  addressSub: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' },
  cardBottomRow: { paddingTop: 10, borderTopWidth: 1, borderTopColor: '#334155', flexDirection: 'row', justifyContent: 'space-between' },
  contactText: { color: '#cbd5e1', fontSize: 11, fontWeight: '600' },
  coordsText: { color: '#3b82f6', fontSize: 11, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#1e293b', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  inputGroup: { marginBottom: 12 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  inputLabel: { color: '#cbd5e1', fontSize: 11, fontWeight: '700' },
  pickMapBtn: { flexDirection: 'row', alignItems: 'center' },
  pickMapText: { color: '#3b82f6', fontSize: 11, fontWeight: '700' },
  input: { backgroundColor: '#0f172a', borderRadius: 12, borderWidth: 1, borderColor: '#334155', color: '#ffffff', paddingHorizontal: 12, height: 44, fontSize: 13 },
  saveSubmitBtn: { backgroundColor: '#2563eb', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  saveSubmitText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
});
