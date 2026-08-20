import * as Location from 'expo-location';
import { emitLocationUpdate } from './tracking-socket';
import { api } from './api';

let locationSubscription: Location.LocationSubscription | null = null;

export async function startDriverLocationTracking(driverId: string, activeShipmentId?: string) {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Location permission denied for driver tracking.');
      return false;
    }

    if (locationSubscription) {
      locationSubscription.remove();
    }

    locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 10000, // Every 10s
        distanceInterval: 15, // Every 15 meters
      },
      (loc) => {
        const { latitude, longitude } = loc.coords;

        // 1. Emit Socket.IO live GPS ping
        emitLocationUpdate(driverId, latitude, longitude, activeShipmentId);

        // 2. Persist to DB via REST API asynchronously
        api.patch(`/drivers/${driverId}/location`, { lat: latitude, lng: longitude }).catch(() => {});
      },
    );

    return true;
  } catch (err) {
    console.error('Error starting location tracking:', err);
    return false;
  }
}

export function stopDriverLocationTracking() {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }
}
