import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

export default function InfoTab() {
  const [activeSection, setActiveSection] = useState<'about' | 'services' | 'terms'>('about');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Banner */}
      <View style={styles.bannerCard}>
        <Text style={styles.bannerTag}>B2B LOGISTICS MARKETPLACE</Text>
        <Text style={styles.bannerTitle}>LogiFlow TMS Solutions</Text>
        <Text style={styles.bannerSub}>Next-generation freight dispatching, real-time driver tracking, and automated enterprise logistics.</Text>
      </View>

      {/* Navigation Pills */}
      <View style={styles.tabPillsContainer}>
        <TouchableOpacity
          style={[styles.pillBtn, activeSection === 'about' && styles.pillBtnActive]}
          onPress={() => setActiveSection('about')}
        >
          <Feather name="info" size={14} color={activeSection === 'about' ? '#ffffff' : '#94a3b8'} style={{ marginRight: 6 }} />
          <Text style={[styles.pillText, activeSection === 'about' && styles.pillTextActive]}>About Us</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pillBtn, activeSection === 'services' && styles.pillBtnActive]}
          onPress={() => setActiveSection('services')}
        >
          <Feather name="truck" size={14} color={activeSection === 'services' ? '#ffffff' : '#94a3b8'} style={{ marginRight: 6 }} />
          <Text style={[styles.pillText, activeSection === 'services' && styles.pillTextActive]}>Fleet & Services</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pillBtn, activeSection === 'terms' && styles.pillBtnActive]}
          onPress={() => setActiveSection('terms')}
        >
          <Feather name="shield" size={14} color={activeSection === 'terms' ? '#ffffff' : '#94a3b8'} style={{ marginRight: 6 }} />
          <Text style={[styles.pillText, activeSection === 'terms' && styles.pillTextActive]}>Privacy & Terms</Text>
        </TouchableOpacity>
      </View>

      {/* SECTION 1: ABOUT US */}
      {activeSection === 'about' && (
        <View style={styles.sectionWrapper}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="globe" size={20} color="#3b82f6" style={{ marginRight: 10 }} />
              <Text style={styles.cardTitle}>Who We Are</Text>
            </View>
            <Text style={styles.cardBody}>
              LogiFlow is a premier B2B Transportation Management System (TMS) connecting commercial enterprises with vetted freight drivers, logistics hubs, and automated dispatching networks.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="cpu" size={20} color="#10b981" style={{ marginRight: 10 }} />
              <Text style={styles.cardTitle}>How the Platform Works</Text>
            </View>

            <View style={styles.stepItem}>
              <View style={[styles.stepNumBadge, { backgroundColor: '#2563eb' }]}>
                <Text style={styles.stepNumText}>1</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>Book Pickup & Dropoff</Text>
                <Text style={styles.stepDesc}>Enter custom locations or select saved warehouses. Get an instant distance & weight price estimate.</Text>
              </View>
            </View>

            <View style={styles.stepItem}>
              <View style={[styles.stepNumBadge, { backgroundColor: '#f59e0b' }]}>
                <Text style={styles.stepNumText}>2</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>Automated Dispatch & Driver Match</Text>
                <Text style={styles.stepDesc}>Our central system assigns an available verified driver based on capacity and proximity.</Text>
              </View>
            </View>

            <View style={styles.stepItem}>
              <View style={[styles.stepNumBadge, { backgroundColor: '#10b981' }]}>
                <Text style={styles.stepNumText}>3</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>Live GPS & Proof of Delivery</Text>
                <Text style={styles.stepDesc}>Track your shipment live on the map. Receive digital signature and photo proof upon delivery.</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* SECTION 2: FLEET & SERVICES */}
      {activeSection === 'services' && (
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionHeading}>Transport Fleet Types</Text>

          <View style={styles.gridRow}>
            <View style={styles.fleetCard}>
              <Feather name="truck" size={24} color="#3b82f6" />
              <Text style={styles.fleetTitle}>Heavy Truck</Text>
              <Text style={styles.fleetCap}>Up to 15,000 kg • 40 m³</Text>
              <Text style={styles.fleetSub}>Palletized industrial freight & heavy machinery.</Text>
            </View>

            <View style={styles.fleetCard}>
              <Feather name="package" size={24} color="#10b981" />
              <Text style={styles.fleetTitle}>Delivery Van</Text>
              <Text style={styles.fleetCap}>Up to 2,500 kg • 12 m³</Text>
              <Text style={styles.fleetSub}>Medium urban cargo & retail inventory dispatch.</Text>
            </View>
          </View>

          <View style={styles.gridRow}>
            <View style={styles.fleetCard}>
              <Feather name="navigation" size={24} color="#f59e0b" />
              <Text style={styles.fleetTitle}>Pickup Truck</Text>
              <Text style={styles.fleetCap}>Up to 1,200 kg • 6 m³</Text>
              <Text style={styles.fleetSub}>Express direct delivery & urgent spare parts.</Text>
            </View>

            <View style={styles.fleetCard}>
              <Feather name="grid" size={24} color="#a855f7" />
              <Text style={styles.fleetTitle}>Trailer</Text>
              <Text style={styles.fleetCap}>Up to 30,000 kg • 80 m³</Text>
              <Text style={styles.fleetSub}>Bulk container transport & intercity freight.</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Service Level Guarantees (SLA)</Text>
            <Text style={styles.cardBody}>
              • 99.4% On-Time Dispatch SLA{'\n'}
              • Real-Time WebSocket Telemetry Updates{'\n'}
              • 24/7 Priority Support & Dispute Resolution{'\n'}
              • Automated Invoicing & Credit Terms
            </Text>
          </View>
        </View>
      )}

      {/* SECTION 3: PRIVACY & TERMS */}
      {activeSection === 'terms' && (
        <View style={styles.sectionWrapper}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="lock" size={20} color="#3b82f6" style={{ marginRight: 10 }} />
              <Text style={styles.cardTitle}>Privacy Policy</Text>
            </View>
            <Text style={styles.cardBody}>
              LogiFlow respects commercial data privacy. All customer account information, delivery addresses, and billing credentials are encrypted using industry-standard JWT and SSL transport security.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="file-text" size={20} color="#f59e0b" style={{ marginRight: 10 }} />
              <Text style={styles.cardTitle}>Terms & Conditions</Text>
            </View>
            <Text style={styles.cardBody}>
              1. Freight Bookings: Clients are responsible for ensuring accurate cargo specifications (weight and volume).{'\n\n'}
              2. Credit Billing: Clients on credit billing terms agree to settle invoices before reaching assigned credit limits.{'\n\n'}
              3. Cancellation Policy: Shipments can be cancelled prior to driver assignment without penalty.
            </Text>
          </View>
        </View>
      )}

      {/* Support CTA */}
      <View style={styles.supportCard}>
        <Feather name="headphones" size={22} color="#ffffff" style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.supportTitle}>Need Help or Custom Freight Quotes?</Text>
          <Text style={styles.supportSub}>Contact our 24/7 Enterprise Support team.</Text>
        </View>
        <TouchableOpacity
          style={styles.supportBtn}
          onPress={() => Linking.openURL('mailto:support@logiflow.com')}
        >
          <Text style={styles.supportBtnText}>Contact Us</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 16, paddingBottom: 40 },
  bannerCard: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 16,
  },
  bannerTag: { color: '#3b82f6', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  bannerTitle: { color: '#ffffff', fontSize: 22, fontWeight: '800', marginTop: 4 },
  bannerSub: { color: '#94a3b8', fontSize: 12, marginTop: 4, lineHeight: 18 },
  tabPillsContainer: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  pillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  pillBtnActive: { backgroundColor: '#2563eb' },
  pillText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  pillTextActive: { color: '#ffffff' },
  sectionWrapper: { gap: 12 },
  sectionHeading: { color: '#f8fafc', fontSize: 15, fontWeight: '800', marginBottom: 4 },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cardTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  cardBody: { color: '#cbd5e1', fontSize: 12, lineHeight: 18 },
  stepItem: { flexDirection: 'row', gap: 12, marginTop: 12 },
  stepNumBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
  stepTitle: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  stepDesc: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  gridRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  fleetCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  fleetTitle: { color: '#ffffff', fontSize: 14, fontWeight: '800', marginTop: 8 },
  fleetCap: { color: '#3b82f6', fontSize: 11, fontWeight: '700', marginTop: 2 },
  fleetSub: { color: '#94a3b8', fontSize: 10, marginTop: 4 },
  supportCard: {
    backgroundColor: '#2563eb',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  supportTitle: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  supportSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },
  supportBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  supportBtnText: { color: '#2563eb', fontSize: 11, fontWeight: '800' },
});
