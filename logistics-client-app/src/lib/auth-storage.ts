import * as SecureStore from 'expo-secure-store';
import { TOKEN_KEY, USER_KEY } from '../config/constants';

export interface ClientUserData {
  id: string;
  email: string;
  name: string;
  companyName: string;
  userType: 'CLIENT';
  clientId: string;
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
    console.error('Error saving access token to SecureStore:', err);
  }
}

export async function getUserData(): Promise<ClientUserData | null> {
  try {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setUserData(user: ClientUserData): Promise<void> {
  try {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Error saving user data to SecureStore:', err);
  }
}

export async function clearAuthSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  } catch (err) {
    console.error('Error clearing SecureStore session:', err);
  }
}
