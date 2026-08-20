import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../src/lib/api';
import { Feather } from '@expo/vector-icons';

const REASONS = [
  'RECEIVER_NOT_AVAILABLE',
  'WRONG_ADDRESS',
  'RECEIVER_REFUSED',
  'DAMAGED_GOODS',
  'ACCESS_DENIED',
];

export default function FailStopScreen() {
  const router = useRouter();
  const { stopId } = useLocalSearchParams<{ stopId: string }>();
  const [selectedReason, setSelectedReason] = useState('RECEIVER_NOT_AVAILABLE');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitFailedStop = async () => {
    if (!stopId) return;

    setSubmitting(true);
    try {
      await api.post(`/pod/stop/${stopId}/fail`, {
        reason: selectedReason,
        note: note || `Exception reported by driver: ${selectedReason}`,
      });

      Alert.alert(
        'Exception Reported ⚠️',
        'Stop marked as FAILED_DELIVERY and recorded in dispatch exception queue.',
        [{ text: 'Return to Route', onPress: () => router.replace('/(tabs)/route') }],
      );
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit exception.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Report Delivery Exception</Text>
        <Text style={styles.sub}>Select reason for failed delivery stop check-in.</Text>

        <Text style={styles.label}>Select Exception Reason</Text>
        {REASONS.map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.reasonOption, selectedReason === r && styles.reasonOptionActive]}
            onPress={() => setSelectedReason(r)}
          >
            <View style={styles.radioCircle}>
              {selectedReason === r && <View style={styles.radioInner} />}
            </View>
            <Text style={styles.reasonText}>{r.replace(/_/g, ' ')}</Text>
          </TouchableOpacity>
        ))}

        <Text style={[styles.label, { marginTop: 16 }]}>Detailed Exception Note</Text>
        <TextInput
          style={styles.input}
          value={note}
          onChangeText={setNote}
          placeholder="e.g. Gate locked, receiver did not answer phone calls."
          placeholderTextColor="#64748b"
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmitFailedStop}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitBtnText}>Submit Delivery Exception →</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  content: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: '#131b2e', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#1e293b' },
  title: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  sub: { color: '#94a3b8', fontSize: 12, marginTop: 2, marginBottom: 16 },
  label: { color: '#cbd5e1', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  reasonOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#090d16', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#1e293b', marginBottom: 8 },
  reasonOptionActive: { borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)' },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#64748b', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#ef4444' },
  reasonText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  input: { backgroundColor: '#090d16', borderRadius: 12, borderWidth: 1, borderColor: '#1e293b', color: '#ffffff', padding: 12, height: 80, fontSize: 13, textAlignVertical: 'top' },
  submitBtn: { backgroundColor: '#ef4444', height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  submitBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
