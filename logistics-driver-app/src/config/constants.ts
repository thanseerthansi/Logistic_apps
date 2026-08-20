import Constants from 'expo-constants';

/**
 * Dynamic Network API Configuration for Driver App
 * 1. Checks process.env.EXPO_PUBLIC_API_URL if configured in .env
 * 2. Auto-detects local host IP from Expo debugger host for physical devices
 * 3. Falls back to localhost for Web / Simulators
 */
const debuggerHost = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
const hostIp = debuggerHost ? debuggerHost.split(':')[0] : null;

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (hostIp ? `http://${hostIp}:3000/api/v1` : 'http://localhost:3000/api/v1');

export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ||
  (hostIp ? `http://${hostIp}:3000` : 'http://localhost:3000');

export const TOKEN_KEY = 'logiflow_driver_token';
export const USER_KEY = 'logiflow_driver_user';
