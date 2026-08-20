import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/lib/api';
import { setAccessToken, setUserData } from '../src/lib/auth-storage';
import { Feather } from '@expo/vector-icons';

export default function DriverRegisterScreen() {
  const router = useRouter();

  // Basic Driver Credentials
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [password, setPassword] = useState('');

  // Owner-Operator Vehicle Onboarding Toggle
  const [isOwnerOperator, setIsOwnerOperator] = useState(false);
  const [truckPlateNumber, setTruckPlateNumber] = useState('');
  const [truckType, setTruckType] = useState<'PICKUP' | 'VAN' | 'TRUCK' | 'TRAILER'>('TRUCK');
  const [truckCapacityKg, setTruckCapacityKg] = useState('5000');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async () => {
    if (!name.trim() || !phone.trim() || !licenseNumber.trim() || !password.trim()) {
      setErrorMsg('Please complete all required driver profile fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (isOwnerOperator && !truckPlateNumber.trim()) {
      setErrorMsg('Please enter your vehicle plate number.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const payload: any = {
        name: name.trim(),
        phone: phone.trim(),
        licenseNumber: licenseNumber.trim().toUpperCase(),
        password,
      };

      if (isOwnerOperator && truckPlateNumber.trim()) {
        payload.truckPlateNumber = truckPlateNumber.trim().toUpperCase();
        payload.truckType = truckType;
        payload.truckCapacityKg = Number(truckCapacityKg) || 5000;
        payload.truckCapacityM3 = (Number(truckCapacityKg) || 5000) / 200;
      }

      const res = await api.post('/auth/register/driver', payload);
      const { accessToken, driver } = res.data;

      await setAccessToken(accessToken);
      await setUserData({
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        licenseNumber: driver.licenseNumber,
        userType: 'DRIVER',
        driverId: driver.id,
        assignedVehicle: driver.assignedVehicle ? {
          plateNumber: driver.assignedVehicle.plateNumber,
          type: driver.assignedVehicle.type,
          capacityKg: driver.assignedVehicle.capacityKg,
        } : undefined,
      });

      Alert.alert(
        'Registration Submitted! 🚛',
        'Your driver profile & vehicle details are now submitted for verification.',
        [{ text: 'Go to Driver App', onPress: () => router.replace('/(tabs)') }],
      );
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Registration failed. Phone or license number already registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBox}>
        <View style={styles.logoBadge}>
          <Feather name="truck" size={32} color="#10b981" />
        </View>
        <Text style={styles.brandTitle}>Driver Onboarding</Text>
        <Text style={styles.headerSub}>Register your license & fleet vehicle to accept trips</Text>
      </View>

      <View style={styles.formCard}>
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Feather name="alert-circle" size={16} color="#ef4444" style={{ marginRight: 8 }} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Legal Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Michael Vance"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+1 (555) 987-6543"
            placeholderTextColor="#64748b"
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Driver License Number *</Text>
          <TextInput
            style={styles.input}
            value={licenseNumber}
            onChangeText={setLicenseNumber}
            placeholder="e.g. DL-902834-TX"
            placeholderTextColor="#64748b"
            autoCapitalize="characters"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password (Min 6 chars) *</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor="#64748b"
            secureTextEntry
          />
        </View>

        {/* OWNER OPERATOR TOGGLE */}
        <TouchableOpacity
          style={styles.ownerOperatorBox}
          onPress={() => setIsOwnerOperator(!isOwnerOperator)}
          activeOpacity={0.8}
        >
          <View style={[styles.checkbox, isOwnerOperator && styles.checkboxActive]}>
            {isOwnerOperator && <Feather name="check" size={14} color="#ffffff" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ownerTitle}>I am an Owner-Operator (I have my own truck)</Text>
            <Text style={styles.ownerSub}>Check this to register your truck plate & vehicle specs now</Text>
          </View>
        </TouchableOpacity>

        {isOwnerOperator && (
          <View style={styles.truckFormBox}>
            <Text style={styles.truckFormTitle}>Owner-Operator Vehicle Specs</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Vehicle Plate Number *</Text>
              <TextInput
                style={styles.input}
                value={truckPlateNumber}
                onChangeText={setTruckPlateNumber}
                placeholder="e.g. TX-882-PL"
                placeholderTextColor="#64748b"
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.gridRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Truck Type</Text>
                <View style={styles.typeSelector}>
                  {(['PICKUP', 'VAN', 'TRUCK', 'TRAILER'] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.typeBtn, truckType === t && styles.typeBtnActive]}
                      onPress={() => setTruckType(t)}
                    >
                      <Text style={[styles.typeBtnText, truckType === t && styles.typeBtnTextActive]}>
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Max Weight Capacity (KG)</Text>
              <TextInput
                style={styles.input}
                value={truckCapacityKg}
                onChangeText={setTruckCapacityKg}
                placeholder="5000"
                placeholderTextColor="#64748b"
                keyboardType="numeric"
              />
            </View>
          </View>
        )}

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitBtnText}>Submit Driver Registration →</Text>
          )}
        </TouchableOpacity>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already registered driver? </Text>
          <TouchableOpacity onPress={() => router.push('/login')}>
            <Text style={styles.linkText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 20, paddingBottom: 50 },
  headerBox: { alignItems: 'center', marginVertical: 20 },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandTitle: { color: '#ffffff', fontSize: 24, fontWeight: '900' },
  headerSub: { color: '#94a3b8', fontSize: 13, textAlign: 'center', marginTop: 4 },
  formCard: {
    backgroundColor: '#1e293b',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#334155',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderColor: 'rgba(239,68,68,0.3)',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorText: { color: '#f87171', fontSize: 12, fontWeight: '600', flex: 1 },
  inputGroup: { marginBottom: 14 },
  label: { color: '#cbd5e1', fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
  },
  ownerOperatorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
    marginVertical: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#64748b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  ownerTitle: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  ownerSub: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  truckFormBox: {
    backgroundColor: 'rgba(16,185,129,0.05)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.2)',
    marginBottom: 14,
  },
  truckFormTitle: { color: '#10b981', fontSize: 13, fontWeight: '800', marginBottom: 12 },
  gridRow: { marginBottom: 14 },
  typeSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typeBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  typeBtnActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  typeBtnText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  typeBtnTextActive: { color: '#ffffff' },
  submitBtn: {
    backgroundColor: '#10b981',
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  submitBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: '#94a3b8', fontSize: 13 },
  linkText: { color: '#10b981', fontSize: 13, fontWeight: '700' },
});
