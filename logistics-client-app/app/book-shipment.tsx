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
} from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../src/lib/api';
import { Warehouse, DestinationAddress } from '../src/types';
import MapPickerModal from '../src/components/MapPickerModal';
import { Feather } from '@expo/vector-icons';

interface QuoteEstimateResult {
  distanceKm: number;
  estimatedPrice: number;
  breakdown: {
    baseRate: number;
    perKmRate: number;
    perKgRate: number;
    minCharge: number;
    distanceKm: number;
    weightKg: number;
    vehicleType: string;
  };
}

export default function BookShipmentScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Data choices
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [destinations, setDestinations] = useState<DestinationAddress[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Pickup Mode & State
  const [pickupMode, setPickupMode] = useState<'saved' | 'custom'>('saved');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [customPickupAddress, setCustomPickupAddress] = useState('');
  const [customPickupLat, setCustomPickupLat] = useState(37.7749);
  const [customPickupLng, setCustomPickupLng] = useState(-122.4194);
  const [customPickupContactPerson, setCustomPickupContactPerson] = useState('');
  const [customPickupContactPhone, setCustomPickupContactPhone] = useState('');
  const [pickupMapVisible, setPickupMapVisible] = useState(false);

  // Dropoff Mode & State
  const [dropoffMode, setDropoffMode] = useState<'saved' | 'custom'>('saved');
  const [selectedDestinationId, setSelectedDestinationId] = useState('');
  const [customDropoffAddress, setCustomDropoffAddress] = useState('');
  const [customDropoffLat, setCustomDropoffLat] = useState(37.8044);
  const [customDropoffLng, setCustomDropoffLng] = useState(-122.2712);
  const [customDropoffContactPerson, setCustomDropoffContactPerson] = useState('');
  const [customDropoffContactPhone, setCustomDropoffContactPhone] = useState('');
  const [saveDropoffAddress, setSaveDropoffAddress] = useState(true);
  const [dropoffMapVisible, setDropoffMapVisible] = useState(false);

  // Goods Manifest Specs
  const [goodsDescription, setGoodsDescription] = useState('2 Pallets of Industrial Components');
  const [weightKg, setWeightKg] = useState('450');
  const [volumeM3, setVolumeM3] = useState('2.2');
  const [packageCount, setPackageCount] = useState('2');
  const [packageType, setPackageType] = useState('PALLET');
  const [vehicleType, setVehicleType] = useState('TRUCK');

  // Estimate state
  const [quoteEstimate, setQuoteEstimate] = useState<QuoteEstimateResult | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadOptions() {
      try {
        const [wRes, dRes] = await Promise.all([
          api.get('/warehouses').catch(() => ({ data: [] })),
          api.get('/clients/me/destinations').catch(() => ({ data: [] })),
        ]);

        setWarehouses(wRes.data);
        if (wRes.data.length > 0) {
          setSelectedWarehouseId(wRes.data[0].id);
        } else {
          setPickupMode('custom');
        }

        setDestinations(dRes.data);
        if (dRes.data.length > 0) {
          setSelectedDestinationId(dRes.data[0].id);
        } else {
          setDropoffMode('custom');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingData(false);
      }
    }
    loadOptions();
  }, []);

  const handleCalculateEstimate = async () => {
    if (pickupMode === 'saved' && !selectedWarehouseId) {
      setErrorMsg('Please select a pickup warehouse.');
      return;
    }
    if (pickupMode === 'custom' && !customPickupAddress.trim()) {
      setErrorMsg('Please enter a custom pickup address.');
      return;
    }

    if (dropoffMode === 'saved' && !selectedDestinationId) {
      setErrorMsg('Please select a dropoff destination.');
      return;
    }
    if (dropoffMode === 'custom' && !customDropoffAddress.trim()) {
      setErrorMsg('Please enter a custom dropoff address.');
      return;
    }

    setEstimating(true);
    setErrorMsg('');

    try {
      let pLat = customPickupLat;
      let pLng = customPickupLng;
      let dLat = customDropoffLat;
      let dLng = customDropoffLng;

      if (pickupMode === 'saved') {
        const wh = warehouses.find((w) => w.id === selectedWarehouseId);
        if (wh) {
          pLat = wh.lat;
          pLng = wh.lng;
        }
      }

      if (dropoffMode === 'saved') {
        const dest = destinations.find((d) => d.id === selectedDestinationId);
        if (dest) {
          dLat = dest.lat;
          dLng = dest.lng;
        }
      }

      const res = await api.post('/shipments/quote', {
        pickupLat: pLat,
        pickupLng: pLng,
        dropoffLat: dLat,
        dropoffLng: dLng,
        weightKg: Number(weightKg),
        vehicleType,
      });

      setQuoteEstimate(res.data);
      setStep(4);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to calculate quote estimate.');
    } finally {
      setEstimating(false);
    }
  };

  const handleConfirmBooking = async () => {
    setSubmitting(true);
    setErrorMsg('');

    try {
      const payload: any = {
        goodsDescription,
        weightKg: Number(weightKg),
        volumeM3: Number(volumeM3),
        packageCount: Number(packageCount),
        packageType,
        vehicleType,
        requestedPickupDate: new Date().toISOString(),
        requestedPickupWindow: '09:00 - 12:00',
        priority: 'STANDARD',
        requiresSignature: true,
        requiresOtp: false,
      };

      if (pickupMode === 'saved') {
        payload.pickupWarehouseId = selectedWarehouseId;
      } else {
        payload.customPickupAddress = customPickupAddress;
        payload.customPickupLat = customPickupLat;
        payload.customPickupLng = customPickupLng;
        payload.customPickupContactPerson = customPickupContactPerson;
        payload.customPickupContactPhone = customPickupContactPhone;
      }

      if (dropoffMode === 'saved') {
        payload.dropoffAddressId = selectedDestinationId;
      } else {
        payload.customDropoffAddress = customDropoffAddress;
        payload.customDropoffLat = customDropoffLat;
        payload.customDropoffLng = customDropoffLng;
        payload.customDropoffContactPerson = customDropoffContactPerson;
        payload.customDropoffContactPhone = customDropoffContactPhone;
        payload.saveDropoffAddress = saveDropoffAddress;
      }

      const res = await api.post('/shipments', payload);

      Alert.alert(
        'Booking Confirmed! 🎉',
        `Shipment Reference ${res.data.shipment?.orderRefNumber || res.data.orderRefNumber} created successfully.`,
        [{ text: 'View Shipments', onPress: () => router.replace('/(tabs)/shipments') }],
      );
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Booking failed. Credit limit may be exceeded.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading dispatch configuration...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Progress Stepper */}
      <View style={styles.stepperContainer}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.stepItem}>
            <View style={[styles.stepCircle, step >= i && styles.stepCircleActive]}>
              <Text style={[styles.stepNumber, step >= i && styles.stepNumberActive]}>{i}</Text>
            </View>
            <Text style={styles.stepLabel}>
              {i === 1 ? 'Pickup' : i === 2 ? 'Dropoff' : i === 3 ? 'Cargo' : 'Review'}
            </Text>
          </View>
        ))}
      </View>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Feather name="alert-circle" size={16} color="#ef4444" style={{ marginRight: 8 }} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {/* STEP 1: PICKUP WAREHOUSE */}
      {step === 1 && (
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>Step 1: Pickup Location</Text>

          {/* Segmented Control */}
          <View style={styles.segmentedContainer}>
            <TouchableOpacity
              style={[styles.segmentBtn, pickupMode === 'saved' && styles.segmentBtnActive]}
              onPress={() => setPickupMode('saved')}
            >
              <Text style={[styles.segmentText, pickupMode === 'saved' && styles.segmentTextActive]}>
                Saved Warehouses ({warehouses.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, pickupMode === 'custom' && styles.segmentBtnActive]}
              onPress={() => setPickupMode('custom')}
            >
              <Text style={[styles.segmentText, pickupMode === 'custom' && styles.segmentTextActive]}>
                + Enter New Location
              </Text>
            </TouchableOpacity>
          </View>

          {pickupMode === 'saved' ? (
            warehouses.length === 0 ? (
              <View style={styles.emptyPromptBox}>
                <Text style={styles.emptyNote}>No saved warehouses found. Switch to enter a custom pickup location.</Text>
                <TouchableOpacity
                  style={styles.switchModeBtn}
                  onPress={() => setPickupMode('custom')}
                >
                  <Text style={styles.switchModeText}>Enter Custom Address →</Text>
                </TouchableOpacity>
              </View>
            ) : (
              warehouses.map((w) => (
                <TouchableOpacity
                  key={w.id}
                  style={[styles.optionCard, selectedWarehouseId === w.id && styles.optionCardActive]}
                  onPress={() => setSelectedWarehouseId(w.id)}
                >
                  <View style={styles.radioCircle}>
                    {selectedWarehouseId === w.id && <View style={styles.radioInner} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionTitle}>{w.name}</Text>
                    <Text style={styles.optionSub}>{w.address}</Text>
                  </View>
                </TouchableOpacity>
              ))
            )
          ) : (
            <View style={styles.customFormBox}>
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Pickup Address / Landmark *</Text>
                  <TouchableOpacity
                    style={styles.pickMapBtn}
                    onPress={() => setPickupMapVisible(true)}
                  >
                    <Feather name="map" size={12} color="#3b82f6" style={{ marginRight: 4 }} />
                    <Text style={styles.pickMapText}>Pick on Map</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.input}
                  value={customPickupAddress}
                  onChangeText={setCustomPickupAddress}
                  placeholder="e.g. Gate 4, Central Logistics Hub"
                  placeholderTextColor="#64748b"
                />
              </View>

              <View style={styles.gridRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Contact Person</Text>
                  <TextInput
                    style={styles.input}
                    value={customPickupContactPerson}
                    onChangeText={setCustomPickupContactPerson}
                    placeholder="e.g. John Doe"
                    placeholderTextColor="#64748b"
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Contact Phone</Text>
                  <TextInput
                    style={styles.input}
                    value={customPickupContactPhone}
                    onChangeText={setCustomPickupContactPhone}
                    placeholder="+1 555-0192"
                    placeholderTextColor="#64748b"
                    keyboardType="phone-pad"
                  />
                </View>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={styles.nextButton}
            onPress={() => setStep(2)}
            disabled={pickupMode === 'saved' ? !selectedWarehouseId : !customPickupAddress.trim()}
          >
            <Text style={styles.nextButtonText}>Next: Select Destination →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* STEP 2: DROPOFF DESTINATION */}
      {step === 2 && (
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>Step 2: Dropoff Destination</Text>

          {/* Segmented Control */}
          <View style={styles.segmentedContainer}>
            <TouchableOpacity
              style={[styles.segmentBtn, dropoffMode === 'saved' && styles.segmentBtnActive]}
              onPress={() => setDropoffMode('saved')}
            >
              <Text style={[styles.segmentText, dropoffMode === 'saved' && styles.segmentTextActive]}>
                Saved Addresses ({destinations.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, dropoffMode === 'custom' && styles.segmentBtnActive]}
              onPress={() => setDropoffMode('custom')}
            >
              <Text style={[styles.segmentText, dropoffMode === 'custom' && styles.segmentTextActive]}>
                + Enter New Address
              </Text>
            </TouchableOpacity>
          </View>

          {dropoffMode === 'saved' ? (
            destinations.length === 0 ? (
              <View style={styles.emptyPromptBox}>
                <Text style={styles.emptyNote}>No saved destination addresses. Switch to enter a custom delivery address.</Text>
                <TouchableOpacity
                  style={styles.switchModeBtn}
                  onPress={() => setDropoffMode('custom')}
                >
                  <Text style={styles.switchModeText}>Enter Custom Delivery Address →</Text>
                </TouchableOpacity>
              </View>
            ) : (
              destinations.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.optionCard, selectedDestinationId === d.id && styles.optionCardActive]}
                  onPress={() => setSelectedDestinationId(d.id)}
                >
                  <View style={styles.radioCircle}>
                    {selectedDestinationId === d.id && <View style={styles.radioInner} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionTitle}>{d.label}</Text>
                    <Text style={styles.optionSub}>{d.address}</Text>
                  </View>
                </TouchableOpacity>
              ))
            )
          ) : (
            <View style={styles.customFormBox}>
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Delivery Address / Destination *</Text>
                  <TouchableOpacity
                    style={styles.pickMapBtn}
                    onPress={() => setDropoffMapVisible(true)}
                  >
                    <Feather name="map" size={12} color="#3b82f6" style={{ marginRight: 4 }} />
                    <Text style={styles.pickMapText}>Pick on Map</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.input}
                  value={customDropoffAddress}
                  onChangeText={setCustomDropoffAddress}
                  placeholder="e.g. 742 Evergreen Terrace, Sector 5"
                  placeholderTextColor="#64748b"
                />
              </View>

              <View style={styles.gridRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Receiver Name</Text>
                  <TextInput
                    style={styles.input}
                    value={customDropoffContactPerson}
                    onChangeText={setCustomDropoffContactPerson}
                    placeholder="e.g. Receiver Name"
                    placeholderTextColor="#64748b"
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Receiver Phone</Text>
                  <TextInput
                    style={styles.input}
                    value={customDropoffContactPhone}
                    onChangeText={setCustomDropoffContactPhone}
                    placeholder="+1 555-0199"
                    placeholderTextColor="#64748b"
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setSaveDropoffAddress(!saveDropoffAddress)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkboxBox, saveDropoffAddress && styles.checkboxBoxActive]}>
                  {saveDropoffAddress && <Feather name="check" size={14} color="#ffffff" />}
                </View>
                <Text style={styles.checkboxText}>Save to My Addresses for future bookings</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.nextButton, { flex: 1 }]}
              onPress={() => setStep(3)}
              disabled={dropoffMode === 'saved' ? !selectedDestinationId : !customDropoffAddress.trim()}
            >
              <Text style={styles.nextButtonText}>Next: Goods Manifest →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* STEP 3: GOODS MANIFEST SPECS */}
      {step === 3 && (
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>Step 3: Cargo & Goods Specs</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Goods / Commodity Description *</Text>
            <TextInput
              style={styles.input}
              value={goodsDescription}
              onChangeText={setGoodsDescription}
              placeholder="e.g. Electronics, Steel Piping, Food Stuffs"
              placeholderTextColor="#64748b"
            />
          </View>

          <View style={styles.gridRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Weight (KG) *</Text>
              <TextInput
                style={styles.input}
                value={weightKg}
                onChangeText={setWeightKg}
                keyboardType="numeric"
                placeholder="450"
                placeholderTextColor="#64748b"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Volume (M³) *</Text>
              <TextInput
                style={styles.input}
                value={volumeM3}
                onChangeText={setVolumeM3}
                keyboardType="numeric"
                placeholder="2.2"
                placeholderTextColor="#64748b"
              />
            </View>
          </View>

          <View style={styles.gridRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Package Count *</Text>
              <TextInput
                style={styles.input}
                value={packageCount}
                onChangeText={setPackageCount}
                keyboardType="numeric"
                placeholder="2"
                placeholderTextColor="#64748b"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Package Type</Text>
              <View style={styles.pickerRow}>
                {['PALLET', 'CARTON', 'LOOSE'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typePill, packageType === type && styles.typePillActive]}
                    onPress={() => setPackageType(type)}
                  >
                    <Text style={[styles.typePillText, packageType === type && styles.typePillTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Required Vehicle Type</Text>
            <View style={styles.pickerRow}>
              {['PICKUP', 'VAN', 'TRUCK', 'TRAILER'].map((v) => (
                <TouchableOpacity
                  key={v}
                  style={[styles.typePill, vehicleType === v && styles.typePillActive]}
                  onPress={() => setVehicleType(v)}
                >
                  <Text style={[styles.typePillText, vehicleType === v && styles.typePillTextActive]}>
                    {v}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => setStep(2)}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.nextButton, { flex: 1 }]}
              onPress={handleCalculateEstimate}
              disabled={estimating}
            >
              {estimating ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.nextButtonText}>Calculate Quote & Review →</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* STEP 4: REVIEW & CONFIRM */}
      {step === 4 && (
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>Step 4: Dynamic KM Price Quote & Review</Text>

          {/* Pricing Highlight Box */}
          {quoteEstimate && (
            <View style={styles.quoteBox}>
              <Text style={styles.quoteLabel}>ESTIMATED ROUTE & FARE QUOTE</Text>
              <Text style={styles.quotePrice}>${quoteEstimate.estimatedPrice.toFixed(2)}</Text>

              <View style={styles.quoteDetailsRow}>
                <View style={styles.quoteBadge}>
                  <Feather name="navigation" size={12} color="#3b82f6" style={{ marginRight: 4 }} />
                  <Text style={styles.quoteBadgeText}>{quoteEstimate.distanceKm} KM Route</Text>
                </View>
                <View style={styles.quoteBadge}>
                  <Feather name="truck" size={12} color="#10b981" style={{ marginRight: 4 }} />
                  <Text style={styles.quoteBadgeText}>{vehicleType}</Text>
                </View>
              </View>

              <View style={styles.breakdownTable}>
                <View style={styles.breakdownRow}>
                  <Text style={styles.bdLabel}>Base Fare</Text>
                  <Text style={styles.bdValue}>${quoteEstimate.breakdown.baseRate.toFixed(2)}</Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.bdLabel}>Distance Charge ({quoteEstimate.distanceKm} km @ ${quoteEstimate.breakdown.perKmRate}/km)</Text>
                  <Text style={styles.bdValue}>${(quoteEstimate.distanceKm * quoteEstimate.breakdown.perKmRate).toFixed(2)}</Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.bdLabel}>Weight Charge ({weightKg} kg @ ${quoteEstimate.breakdown.perKgRate}/kg)</Text>
                  <Text style={styles.bdValue}>${(Number(weightKg) * quoteEstimate.breakdown.perKgRate).toFixed(2)}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.summaryCard}>
            <Text style={styles.summaryHeader}>Route & Cargo Manifest</Text>

            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Pickup:</Text>
              <Text style={styles.summaryVal}>
                {pickupMode === 'saved'
                  ? warehouses.find((w) => w.id === selectedWarehouseId)?.address
                  : customPickupAddress}
              </Text>
            </View>

            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Dropoff:</Text>
              <Text style={styles.summaryVal}>
                {dropoffMode === 'saved'
                  ? destinations.find((d) => d.id === selectedDestinationId)?.address
                  : customDropoffAddress}
              </Text>
            </View>

            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Cargo:</Text>
              <Text style={styles.summaryVal}>
                {goodsDescription} ({weightKg}kg • {packageCount} {packageType})
              </Text>
            </View>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => setStep(3)}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmButton, { flex: 1 }]}
              onPress={handleConfirmBooking}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.confirmButtonText}>Confirm & Book Dispatch →</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* MAP PICKER MODALS */}
      <MapPickerModal
        visible={pickupMapVisible}
        title="Pick Custom Pickup Location"
        initialLat={customPickupLat}
        initialLng={customPickupLng}
        onClose={() => setPickupMapVisible(false)}
        onConfirm={(loc) => {
          setCustomPickupAddress(loc.address);
          setCustomPickupLat(loc.lat);
          setCustomPickupLng(loc.lng);
        }}
      />

      <MapPickerModal
        visible={dropoffMapVisible}
        title="Pick Custom Dropoff Location"
        initialLat={customDropoffLat}
        initialLng={customDropoffLng}
        onClose={() => setDropoffMapVisible(false)}
        onConfirm={(loc) => {
          setCustomDropoffAddress(loc.address);
          setCustomDropoffLat(loc.lat);
          setCustomDropoffLng(loc.lng);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 16, paddingBottom: 40 },
  loadingContainer: { flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: '#94a3b8', fontSize: 13, marginTop: 12 },
  stepperContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18, paddingHorizontal: 10 },
  stepItem: { alignItems: 'center' },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#334155', alignItems: 'center', justifyContent: 'center' },
  stepCircleActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  stepNumber: { color: '#64748b', fontSize: 12, fontWeight: '800' },
  stepNumberActive: { color: '#ffffff' },
  stepLabel: { color: '#94a3b8', fontSize: 10, fontWeight: '600', marginTop: 4 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)', borderRadius: 12, padding: 12, marginBottom: 16 },
  errorText: { color: '#f87171', fontSize: 12, fontWeight: '600', flex: 1 },
  stepCard: { backgroundColor: '#1e293b', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#334155' },
  stepTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800', marginBottom: 16 },
  segmentedContainer: { flexDirection: 'row', backgroundColor: '#0f172a', borderRadius: 12, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: '#334155' },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  segmentBtnActive: { backgroundColor: '#2563eb' },
  segmentText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  segmentTextActive: { color: '#ffffff' },
  emptyPromptBox: { padding: 20, alignItems: 'center' },
  emptyNote: { color: '#94a3b8', fontSize: 12, textAlign: 'center', marginBottom: 12 },
  switchModeBtn: { backgroundColor: '#334155', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  switchModeText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  optionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f172a', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#334155', marginBottom: 10 },
  optionCardActive: { borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.08)' },
  radioCircle: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#64748b', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563eb' },
  optionTitle: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  optionSub: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  customFormBox: { gap: 12, marginBottom: 12 },
  inputGroup: { marginBottom: 10 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  label: { color: '#cbd5e1', fontSize: 11, fontWeight: '700' },
  pickMapBtn: { flexDirection: 'row', alignItems: 'center' },
  pickMapText: { color: '#3b82f6', fontSize: 11, fontWeight: '700' },
  input: { backgroundColor: '#0f172a', borderRadius: 12, borderWidth: 1, borderColor: '#334155', color: '#ffffff', paddingHorizontal: 12, height: 44, fontSize: 13 },
  gridRow: { flexDirection: 'row', gap: 10 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  checkboxBox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#64748b', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  checkboxBoxActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  checkboxText: { color: '#cbd5e1', fontSize: 12 },
  pickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  typePill: { backgroundColor: '#0f172a', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#334155' },
  typePillActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  typePillText: { color: '#94a3b8', fontSize: 10, fontWeight: '700' },
  typePillTextActive: { color: '#ffffff' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  backButton: { width: 80, backgroundColor: '#334155', borderRadius: 14, alignItems: 'center', justifyContent: 'center', height: 48 },
  backButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  nextButton: { backgroundColor: '#2563eb', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nextButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  confirmButton: { backgroundColor: '#10b981', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  confirmButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  quoteBox: { backgroundColor: '#0f172a', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#3b82f6', marginBottom: 16 },
  quoteLabel: { color: '#3b82f6', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  quotePrice: { color: '#ffffff', fontSize: 32, fontWeight: '900', marginTop: 4 },
  quoteDetailsRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 12 },
  quoteBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  quoteBadgeText: { color: '#cbd5e1', fontSize: 11, fontWeight: '700' },
  breakdownTable: { borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 10, gap: 6 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bdLabel: { color: '#94a3b8', fontSize: 11 },
  bdValue: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  summaryCard: { backgroundColor: '#0f172a', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#334155', marginBottom: 16, gap: 8 },
  summaryHeader: { color: '#cbd5e1', fontSize: 12, fontWeight: '800', marginBottom: 4 },
  summaryLine: { flexDirection: 'row', gap: 6 },
  summaryLabel: { color: '#94a3b8', fontSize: 12, fontWeight: '700', width: 60 },
  summaryVal: { color: '#ffffff', fontSize: 12, flex: 1 },
});
