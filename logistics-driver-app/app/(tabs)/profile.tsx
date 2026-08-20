import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { getUserData, clearAuthSession, DriverUserData } from '../../src/lib/auth-storage';
import { api } from '../../src/lib/api';
import { stopDriverLocationTracking } from '../../src/lib/location-service';
import { Feather } from '@expo/vector-icons';

export default function DriverProfileTab() {
  const router = useRouter();
  const [driver, setDriver] = useState<DriverUserData | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  // Edit Profile State
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDriver = async () => {
    const u = await getUserData();
    setDriver(u);
    if (u) {
      setName(u.name || '');
      setPhone(u.phone || '');
      setLicenseNumber(u.licenseNumber || '');
    }
  };

  useEffect(() => {
    loadDriver();
  }, []);

  const handleToggleOnline = async (val: boolean) => {
    setIsOnline(val);
    if (!driver?.driverId) return;

    try {
      await api.patch(`/drivers/${driver.driverId}/status`, {
        status: val ? 'AVAILABLE' : 'OFFLINE',
      });
    } catch (err) {
      console.error('Failed to update driver status:', err);
    }
  };

  const handleSaveProfile = async () => {
    if (!name.trim() || !phone.trim() || !licenseNumber.trim()) {
      Alert.alert('Please complete all required fields.');
      return;
    }

    setSaving(true);
    try {
      if (driver?.driverId) {
        await api.patch(`/drivers/${driver.driverId}`, {
          name: name.trim(),
          phone: phone.trim(),
          licenseNumber: licenseNumber.trim().toUpperCase(),
        });
        Alert.alert('Driver profile updated successfully! 🚛');
        setIsEditing(false);
        loadDriver();
      }
    } catch (err) {
      Alert.alert('Failed to update driver profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    stopDriverLocationTracking();
    await clearAuthSession();
    router.replace('/login');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <View style={styles.headerCard}>
        <View style={styles.avatarBox}>
          <Text style={styles.avatarText}>{name ? name.slice(0, 2).toUpperCase() : 'DR'}</Text>
        </View>
        <Text style={styles.driverName}>{driver?.name}</Text>
        <Text style={styles.phoneText}>{driver?.phone}</Text>
      </View>

      {/* Duty Status Switch */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchTitle}>Driver Duty Status</Text>
            <Text style={styles.switchSub}>{isOnline ? 'ONLINE (Receiving Dispatches)' : 'OFFLINE'}</Text>
          </View>
          <Switch
            value={isOnline}
            onValueChange={handleToggleOnline}
            trackColor={{ false: '#334155', true: '#10b981' }}
            thumbColor="#ffffff"
          />
        </View>
      </View>

      {/* Vehicle & Credentials Info Card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardHeaderTitle}>Credentials & Assigned Truck</Text>
          <TouchableOpacity style={styles.editToggleBtn} onPress={() => setIsEditing(!isEditing)}>
            <Feather name={isEditing ? 'x' : 'edit-2'} size={14} color="#10b981" style={{ marginRight: 4 }} />
            <Text style={styles.editToggleText}>{isEditing ? 'Cancel' : 'Edit Info'}</Text>
          </TouchableOpacity>
        </View>

        {isEditing ? (
          <View style={styles.editForm}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Driver Legal Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Full Name"
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone Number"
                placeholderTextColor="#64748b"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>License Number</Text>
              <TextInput
                style={styles.input}
                value={licenseNumber}
                onChangeText={setLicenseNumber}
                placeholder="License Number"
                placeholderTextColor="#64748b"
                autoCapitalize="characters"
              />
            </View>

            <TouchableOpacity style={styles.saveSubmitBtn} onPress={handleSaveProfile} disabled={saving}>
              {saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveSubmitText}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>License Number</Text>
              <Text style={styles.infoVal}>{driver?.licenseNumber || 'DL-88990021'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Assigned Vehicle</Text>
              <Text style={[styles.infoVal, { color: '#10b981' }]}>
                {driver?.assignedVehicle?.plateNumber || 'TRK-8899-X'} ({driver?.assignedVehicle?.type || 'TRUCK'})
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Vehicle Max Payload</Text>
              <Text style={styles.infoVal}>{driver?.assignedVehicle?.capacityKg || 5000} KG</Text>
            </View>
          </View>
        )}
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={18} color="#ef4444" style={{ marginRight: 8 }} />
        <Text style={styles.logoutBtnText}>Sign Out Driver Console</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  content: { padding: 16, paddingBottom: 40 },
  headerCard: { backgroundColor: '#131b2e', borderRadius: 20, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#1e293b', marginBottom: 16 },
  avatarBox: { width: 64, height: 64, borderRadius: 20, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  driverName: { color: '#ffffff', fontSize: 20, fontWeight: '800' },
  phoneText: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
  card: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1e293b', marginBottom: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  switchSub: { color: '#10b981', fontSize: 12, fontWeight: '700', marginTop: 2 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  cardHeaderTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '800' },
  editToggleBtn: { flexDirection: 'row', alignItems: 'center' },
  editToggleText: { color: '#10b981', fontSize: 12, fontWeight: '700' },
  editForm: { gap: 10 },
  inputGroup: { marginBottom: 4 },
  inputLabel: { color: '#cbd5e1', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  input: { backgroundColor: '#090d16', borderRadius: 12, borderWidth: 1, borderColor: '#1e293b', color: '#ffffff', paddingHorizontal: 12, height: 44, fontSize: 13 },
  saveSubmitBtn: { backgroundColor: '#10b981', height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  saveSubmitText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  infoLabel: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  infoVal: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(239, 68, 68, 0.15)', borderRadius: 14, height: 50, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)', marginTop: 10 },
  logoutBtnText: { color: '#ef4444', fontSize: 15, fontWeight: '800' },
});
