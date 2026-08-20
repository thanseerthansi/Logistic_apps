import * as SecureStore from 'expo-secure-store';
import { TOKEN_KEY, USER_KEY } from '../config/constants';

export interface DriverUserData {
  id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  status?: string;
  userType: 'DRIVER';
  driverId: string;
  assignedVehicle?: {
    plateNumber: string;
    type: string;
    capacityKg: number;
  };
}

export async function getAccessToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setAccessToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch (err) {
    console.error('Error saving access token:', err);
  }
}

export async function getUserData(): Promise<DriverUserData | null> {
  try {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setUserData(user: DriverUserData): Promise<void> {
  try {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Error saving user data:', err);
  }
}

export async function clearAuthSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  } catch (err) {
    console.error('Error clearing session:', err);
  }
}
