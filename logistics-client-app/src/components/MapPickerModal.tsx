import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  FlatList,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

interface MapPickerModalProps {
  visible: boolean;
  title: string;
  initialLat?: number;
  initialLng?: number;
  onClose: () => void;
  onConfirm: (location: { address: string; lat: number; lng: number }) => void;
}

interface SearchSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export default function MapPickerModal({
  visible,
  title,
  initialLat = 37.7749,
  initialLng = -122.4194,
  onClose,
  onConfirm,
}: MapPickerModalProps) {
  const [lat, setLat] = useState(initialLat);
  const [lng, setLng] = useState(initialLng);
  const [address, setAddress] = useState('Loading address...');
  const [geocoding, setGeocoding] = useState(false);

  // Search Autocomplete State
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (visible) {
      setLat(initialLat);
      setLng(initialLng);
      setSearchQuery('');
      setSuggestions([]);
      setShowSuggestions(false);
      reverseGeocode(initialLat, initialLng);
    }
  }, [visible, initialLat, initialLng]);

  const reverseGeocode = async (targetLat: number, targetLng: number) => {
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${targetLat}&lon=${targetLng}&zoom=18&addressdetails=1`,
        { headers: { 'User-Agent': 'LogiFlow-TMS-App/1.0' } },
      );
      const data = await res.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress(`Location (${targetLat.toFixed(4)}, ${targetLng.toFixed(4)})`);
      }
    } catch {
      setAddress(`Pin Location (${targetLat.toFixed(4)}, ${targetLng.toFixed(4)})`);
    } finally {
      setGeocoding(false);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (text.trim().length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            text.trim(),
          )}&limit=5&addressdetails=1`,
          { headers: { 'User-Agent': 'LogiFlow-TMS-App/1.0' } },
        );
        const data = await res.json();
        if (Array.isArray(data)) {
          setSuggestions(data);
          setShowSuggestions(true);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const handleSelectSuggestion = (item: SearchSuggestion) => {
    const targetLat = parseFloat(item.lat);
    const targetLng = parseFloat(item.lon);
    setLat(targetLat);
    setLng(targetLng);
    setAddress(item.display_name);
    setSearchQuery(item.display_name.split(',')[0]);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handlePanMap = (deltaLat: number, deltaLng: number) => {
    const newLat = lat + deltaLat;
    const newLng = lng + deltaLng;
    setLat(newLat);
    setLng(newLng);
    reverseGeocode(newLat, newLng);
  };

  const handleLocateMe = () => {
    // User live location trigger fallback
    const userLat = 37.7833;
    const userLng = -122.4167;
    setLat(userLat);
    setLng(userLng);
    reverseGeocode(userLat, userLng);
  };

  const handleConfirm = () => {
    if (!address) {
      Alert.alert('Please select a valid location.');
      return;
    }
    onConfirm({ address, lat, lng });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Feather name="x" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Floating Autocomplete Search Overlay */}
        <View style={styles.searchOverlay}>
          <View style={styles.searchBarWrapper}>
            <Feather name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search address, city, or landmark..."
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={handleSearchChange}
            />
            {searching ? (
              <ActivityIndicator color="#3b82f6" size="small" />
            ) : searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => { setSearchQuery(''); setSuggestions([]); setShowSuggestions(false); }}>
                <Feather name="x-circle" size={16} color="#94a3b8" />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Search Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <View style={styles.suggestionsCard}>
              <FlatList
                data={suggestions}
                keyExtractor={(item) => String(item.place_id)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.suggestionItem}
                    onPress={() => handleSelectSuggestion(item)}
                  >
                    <Feather name="map-pin" size={14} color="#3b82f6" style={{ marginRight: 8, marginTop: 2 }} />
                    <Text style={styles.suggestionText} numberOfLines={2}>
                      {item.display_name}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
        </View>

        {/* Map Canvas Simulator */}
        <View style={styles.mapCanvas}>
          <View style={styles.gridLineHorizontal} />
          <View style={styles.gridLineVertical} />

          {/* Center Target Pin (Fixed in Center) */}
          <View style={styles.pinContainer}>
            <View style={styles.pinCallout}>
              <Text style={styles.pinCalloutText}>Uber Target Pin</Text>
            </View>
            <View style={styles.pinDot}>
              <Feather name="map-pin" size={36} color="#ef4444" />
            </View>
          </View>

          {/* Floating GPS "My Location" Button */}
          <TouchableOpacity
            style={styles.gpsFloatingBtn}
            onPress={handleLocateMe}
            activeOpacity={0.85}
          >
            <Feather name="navigation" size={20} color="#2563eb" />
          </TouchableOpacity>

          {/* Map Pan Directions */}
          <View style={styles.panControls}>
            <TouchableOpacity style={styles.panBtn} onPress={() => handlePanMap(0.005, 0)}>
              <Feather name="chevron-up" size={22} color="#ffffff" />
            </TouchableOpacity>
            <View style={styles.panRow}>
              <TouchableOpacity style={styles.panBtn} onPress={() => handlePanMap(0, -0.005)}>
                <Feather name="chevron-left" size={22} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.panBtn} onPress={() => handlePanMap(0, 0.005)}>
                <Feather name="chevron-right" size={22} color="#ffffff" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.panBtn} onPress={() => handlePanMap(-0.005, 0)}>
              <Feather name="chevron-down" size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Address Confirmation Preview Card */}
        <View style={styles.bottomCard}>
          <View style={styles.addressRow}>
            <View style={styles.targetIconBadge}>
              <Feather name="target" size={18} color="#2563eb" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.coordsLabel}>
                GPS: {lat.toFixed(5)}, {lng.toFixed(5)}
              </Text>
              {geocoding ? (
                <ActivityIndicator color="#3b82f6" style={{ alignSelf: 'flex-start', marginTop: 4 }} />
              ) : (
                <Text style={styles.addressText} numberOfLines={2}>
                  {address}
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} activeOpacity={0.85}>
            <Text style={styles.confirmBtnText}>Confirm Location →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: {
    height: 56,
    backgroundColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  searchOverlay: {
    position: 'absolute',
    top: 66,
    left: 16,
    right: 16,
    zIndex: 50,
  },
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  searchInput: { flex: 1, color: '#ffffff', fontSize: 13, fontWeight: '600' },
  suggestionsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#334155',
    maxHeight: 200,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  suggestionText: { color: '#cbd5e1', fontSize: 12, flex: 1, lineHeight: 16 },
  mapCanvas: {
    flex: 1,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  gridLineHorizontal: { position: 'absolute', width: '100%', height: 1, backgroundColor: '#334155' },
  gridLineVertical: { position: 'absolute', height: '100%', width: 1, backgroundColor: '#334155' },
  pinContainer: { alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  pinCallout: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2563eb',
    marginBottom: 4,
  },
  pinCalloutText: { color: '#2563eb', fontSize: 11, fontWeight: '800' },
  pinDot: { marginBottom: 12 },
  gpsFloatingBtn: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  panControls: { position: 'absolute', bottom: 20, right: 20, alignItems: 'center', gap: 6 },
  panRow: { flexDirection: 'row', gap: 6 },
  panBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCard: {
    backgroundColor: '#1e293b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderColor: '#334155',
  },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  targetIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(37,99,235,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  coordsLabel: { color: '#3b82f6', fontSize: 11, fontWeight: '800' },
  addressText: { color: '#ffffff', fontSize: 13, fontWeight: '600', marginTop: 2, lineHeight: 18 },
  confirmBtn: {
    backgroundColor: '#2563eb',
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
});
