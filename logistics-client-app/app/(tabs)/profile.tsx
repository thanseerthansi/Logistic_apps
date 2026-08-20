import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { getUserData, clearAuthSession, ClientUserData } from '../../src/lib/auth-storage';
import { api } from '../../src/lib/api';
import { Feather } from '@expo/vector-icons';

interface ClientProfileDetail {
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  billingType: string;
  creditLimit: number;
  creditBalance: number;
}

export default function ProfileTab() {
  const router = useRouter();
  const [userData, setUserDataState] = useState<ClientUserData | null>(null);
  const [clientDetail, setClientDetail] = useState<ClientProfileDetail | null>(null);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchProfile = async () => {
    const u = await getUserData();
    setUserDataState(u);

    if (u?.clientId) {
      try {
        const res = await api.get(`/clients/${u.clientId}`);
        setClientDetail(res.data);
        setCompanyName(res.data.companyName || '');
        setContactPerson(res.data.contactPerson || '');
        setPhone(res.data.phone || '');
        setEmail(res.data.email || '');
      } catch (err) {
        console.error(err);
      }
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveProfile = async () => {
    if (!companyName.trim() || !contactPerson.trim() || !phone.trim() || !email.trim()) {
      Alert.alert('Please complete all required fields.');
      return;
    }

    setSaving(true);
    try {
      if (userData?.clientId) {
        await api.patch(`/clients/${userData.clientId}`, {
          companyName: companyName.trim(),
          contactPerson: contactPerson.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
        });
        Alert.alert('Profile updated successfully! 🎉');
        setIsEditing(false);
        fetchProfile();
      }
    } catch (err: any) {
      Alert.alert('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await clearAuthSession();
    router.replace('/login');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <View style={styles.profileHeaderCard}>
        <View style={styles.avatarBox}>
          <Text style={styles.avatarText}>
            {companyName ? companyName.slice(0, 2).toUpperCase() : 'CL'}
          </Text>
        </View>
        <Text style={styles.companyName}>{clientDetail?.companyName || userData?.companyName}</Text>
        <Text style={styles.userEmail}>{userData?.email}</Text>
      </View>

      {/* Standalone Address Book Shortcut */}
      <TouchableOpacity
        style={styles.addressBookCard}
        onPress={() => router.push('/addresses')}
        activeOpacity={0.85}
      >
        <View style={styles.addressBookIcon}>
          <Feather name="map-pin" size={22} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.addressBookTitle}>My Saved Address Book</Text>
          <Text style={styles.addressBookSub}>Manage pickup warehouses & delivery destinations</Text>
        </View>
        <Feather name="chevron-right" size={20} color="#3b82f6" />
      </TouchableOpacity>

      {/* Edit / Account Profile Card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardHeaderTitle}>Client Account Profile</Text>
          <TouchableOpacity
            style={styles.editToggleBtn}
            onPress={() => setIsEditing(!isEditing)}
          >
            <Feather name={isEditing ? 'x' : 'edit-2'} size={14} color="#3b82f6" style={{ marginRight: 4 }} />
            <Text style={styles.editToggleText}>{isEditing ? 'Cancel' : 'Edit Profile'}</Text>
          </TouchableOpacity>
        </View>

        {isEditing ? (
          <View style={styles.editForm}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Company Name</Text>
              <TextInput
                style={styles.input}
                value={companyName}
                onChangeText={setCompanyName}
                placeholder="Company Name"
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Primary Contact Person</Text>
              <TextInput
                style={styles.input}
                value={contactPerson}
                onChangeText={setContactPerson}
                placeholder="Contact Person"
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
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Email Address"
                placeholderTextColor="#64748b"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <TouchableOpacity
              style={styles.saveProfileBtn}
              onPress={handleSaveProfile}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.saveProfileText}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Primary Contact</Text>
              <Text style={styles.infoValue}>{clientDetail?.contactPerson || 'N/A'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone Number</Text>
              <Text style={styles.infoValue}>{clientDetail?.phone || 'N/A'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Billing Type</Text>
              <View style={styles.badgePill}>
                <Text style={styles.badgeText}>{clientDetail?.billingType || 'PREPAID'}</Text>
              </View>
            </View>

            {clientDetail?.billingType === 'CREDIT' && (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Credit Balance Used</Text>
                  <Text style={[styles.infoValue, { color: '#ef4444' }]}>
                    ${Number(clientDetail.creditBalance).toFixed(2)}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Approved Credit Limit</Text>
                  <Text style={styles.infoValue}>${Number(clientDetail.creditLimit).toFixed(2)}</Text>
                </View>
              </>
            )}
          </View>
        )}
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={18} color="#ef4444" style={{ marginRight: 8 }} />
        <Text style={styles.logoutText}>Sign Out of Account</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 16, paddingBottom: 40 },
  profileHeaderCard: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 14,
  },
  avatarBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
  companyName: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  userEmail: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  addressBookCard: {
    backgroundColor: '#1e293b',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  addressBookIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  addressBookTitle: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  addressBookSub: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  cardHeaderTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '700' },
  editToggleBtn: { flexDirection: 'row', alignItems: 'center' },
  editToggleText: { color: '#3b82f6', fontSize: 12, fontWeight: '700' },
  editForm: { gap: 12 },
  inputGroup: { marginBottom: 4 },
  inputLabel: { color: '#cbd5e1', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
  },
  saveProfileBtn: {
    backgroundColor: '#2563eb',
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveProfileText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  infoLabel: { color: '#94a3b8', fontSize: 13, fontWeight: '500' },
  infoValue: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  badgePill: { backgroundColor: 'rgba(59, 130, 246, 0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: '#3b82f6', fontSize: 11, fontWeight: '700' },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 14,
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutText: { color: '#ef4444', fontSize: 14, fontWeight: '700' },
});
