import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path } from 'react-native-svg';
import { api } from '../src/lib/api';
import { TripStop } from '../src/types';
import { Feather } from '@expo/vector-icons';

export default function SubmitPodScreen() {
  const router = useRouter();
  const { stopId } = useLocalSearchParams<{ stopId: string }>();
  const [stop, setStop] = useState<TripStop | null>(null);

  // Form State
  const [receiverName, setReceiverName] = useState('Sarah Receiver');
  const [receiverPhone, setReceiverPhone] = useState('+1555333444');
  const [otpCode, setOtpCode] = useState('');
  const [notes, setNotes] = useState('');

  // Photos & Signature State
  const [photos, setPhotos] = useState<string[]>([]);
  const [paths, setPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadStop() {
      if (!stopId) return;
      try {
        const res = await api.get('/trips');
        for (const trip of res.data) {
          const found = trip.stops.find((s: TripStop) => s.id === stopId);
          if (found) {
            setStop(found);
            if (found.shipmentOrder.dropoffAddress) {
              setReceiverName(found.shipmentOrder.dropoffAddress.contactPerson || '');
              setReceiverPhone(found.shipmentOrder.dropoffAddress.contactPhone || '');
            }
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

  const handlePickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Needed', 'Photo library permission is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].uri) {
        setPhotos([...photos, result.assets[0].uri]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTouchMove = (evt: any) => {
    const { locationX, locationY } = evt.nativeEvent;
    if (!currentPath) {
      setCurrentPath(`M${locationX.toFixed(1)},${locationY.toFixed(1)}`);
    } else {
      setCurrentPath(`${currentPath} L${locationX.toFixed(1)},${locationY.toFixed(1)}`);
    }
  };

  const handleTouchEnd = () => {
    if (currentPath) {
      setPaths([...paths, currentPath]);
      setCurrentPath('');
    }
  };

  const clearSignature = () => {
    setPaths([]);
    setCurrentPath('');
  };

  const handleSubmitPod = async () => {
    if (!receiverName || !receiverPhone) {
      setErrorMsg('Please enter receiver name and phone number.');
      return;
    }

    if (stop?.shipmentOrder.requiresOtp && !otpCode) {
      setErrorMsg('This shipment requires an OTP code from the receiver.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    // Generate lightweight mock Base64 signature placeholder if paths drawn
    const signatureDataUrl = paths.length > 0
      ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
      : 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    try {
      await api.post('/pod/submit', {
        tripStopId: stopId,
        receiverName,
        receiverPhone,
        signatureImage: signatureDataUrl,
        photoImages: photos.length > 0 ? photos : ['https://storage.local/cargo_delivery.jpg'],
        otpCode: otpCode || undefined,
        notes: notes || 'Delivered safely and inspected.',
      });

      Alert.alert(
        'Delivery Complete! 🎉',
        'Proof of Delivery (POD) has been submitted to the dispatch system.',
        [{ text: 'Return to Active Route', onPress: () => router.replace('/(tabs)/route') }],
      );
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'POD submission failed.');
    } finally {
      setSubmitting(false);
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

  const dest = stop.shipmentOrder.dropoffAddress;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Destination Card */}
      <View style={styles.card}>
        <Text style={styles.locTitle}>🏁 {dest?.label}</Text>
        <Text style={styles.locAddr}>{dest?.address}</Text>
        <Text style={styles.orderRef}>Order Ref: {stop.shipmentOrder.orderRefNumber}</Text>
      </View>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Feather name="alert-circle" size={16} color="#ef4444" style={{ marginRight: 8 }} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {/* Form Fields */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Receiver Verification</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Receiver Name *</Text>
          <TextInput
            style={styles.input}
            value={receiverName}
            onChangeText={setReceiverName}
            placeholder="John Receiver"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Receiver Phone Number *</Text>
          <TextInput
            style={styles.input}
            value={receiverPhone}
            onChangeText={setReceiverPhone}
            keyboardType="phone-pad"
            placeholder="+1 555-333-4444"
            placeholderTextColor="#64748b"
          />
        </View>

        {stop.shipmentOrder.requiresOtp && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Delivery OTP Code (Required)</Text>
            <TextInput
              style={[styles.input, { borderColor: '#f59e0b', fontSize: 18, fontStyle: 'italic' }]}
              value={otpCode}
              onChangeText={setOtpCode}
              keyboardType="number-pad"
              placeholder="Enter 4-digit OTP"
              placeholderTextColor="#64748b"
            />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Delivery Notes (Optional)</Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Delivered to Loading Dock #2"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      {/* Cargo Photos Picker */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Cargo Delivery Proof Photos</Text>
          <TouchableOpacity style={styles.addPhotoBtn} onPress={handlePickPhoto}>
            <Feather name="camera" size={14} color="#ffffff" style={{ marginRight: 4 }} />
            <Text style={styles.addPhotoText}>Add Photo</Text>
          </TouchableOpacity>
        </View>

        {photos.length === 0 ? (
          <Text style={styles.photoEmptyNote}>No photos attached yet. Click Add Photo to upload cargo proof.</Text>
        ) : (
          <View style={styles.photoGrid}>
            {photos.map((p, idx) => (
              <Image key={idx} source={{ uri: p }} style={styles.thumbImg} />
            ))}
          </View>
        )}
      </View>

      {/* Touch Signature Capture Pad */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Receiver Signature Capture</Text>
          <TouchableOpacity onPress={clearSignature}>
            <Text style={styles.clearText}>Clear Signature</Text>
          </TouchableOpacity>
        </View>

        <View
          style={styles.sigCanvas}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <Svg style={StyleSheet.absoluteFill}>
            {paths.map((p, idx) => (
              <Path key={idx} d={p} stroke="#10b981" strokeWidth={3} fill="none" />
            ))}
            {currentPath ? <Path d={currentPath} stroke="#10b981" strokeWidth={3} fill="none" /> : null}
          </Svg>
          {paths.length === 0 && !currentPath && (
            <Text style={styles.canvasPlaceholder}>Sign here with finger...</Text>
          )}
        </View>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmitPod}
        disabled={submitting}
        activeOpacity={0.85}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.submitBtnText}>Complete Delivery & Submit POD →</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  content: { padding: 16, paddingBottom: 40 },
  centerBox: { flex: 1, backgroundColor: '#090d16', alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#ef4444', fontSize: 13, fontWeight: '700' },
  card: { backgroundColor: '#131b2e', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#1e293b', marginBottom: 14 },
  locTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  locAddr: { color: '#cbd5e1', fontSize: 12, marginTop: 2 },
  orderRef: { color: '#3b82f6', fontSize: 12, fontWeight: '800', marginTop: 6 },
  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(239,68,68,0.15)', padding: 12, borderRadius: 12, marginBottom: 14 },
  cardTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '800', marginBottom: 12 },
  inputGroup: { marginBottom: 12 },
  label: { color: '#cbd5e1', fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { backgroundColor: '#090d16', borderRadius: 12, borderWidth: 1, borderColor: '#1e293b', color: '#ffffff', paddingHorizontal: 12, height: 46, fontSize: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  addPhotoBtn: { backgroundColor: '#2563eb', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  addPhotoText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  photoEmptyNote: { color: '#64748b', fontSize: 11 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbImg: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
  clearText: { color: '#ef4444', fontSize: 11, fontWeight: '700' },
  sigCanvas: { height: 120, backgroundColor: '#090d16', borderRadius: 14, borderWidth: 1, borderColor: '#1e293b', alignItems: 'center', justifyContent: 'center' },
  canvasPlaceholder: { color: '#475569', fontSize: 12, fontWeight: '600' },
  submitBtn: { backgroundColor: '#10b981', height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
});
