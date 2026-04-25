// In production, use relative URLs so the frontend hits the same origin
// it was served from. In dev, point at the backend on :3001.

const isDevelopment = import.meta.env.DEV;

export const API_BASE_URL = isDevelopment 
  ? 'http://localhost:3001'
  : ''; // Empty string means relative URLs (same origin)

export const API_ENDPOINTS = {
  auth: {
    verify: `${API_BASE_URL}/api/auth/verify`,
    login: `${API_BASE_URL}/api/auth/login`,
    register: `${API_BASE_URL}/api/auth/register`,
    logout: `${API_BASE_URL}/api/auth/logout`,
    switchPlatoon: `${API_BASE_URL}/api/auth/switch-platoon`,
    joinPlatoon: `${API_BASE_URL}/api/auth/join-platoon`,
    createPlatoon: `${API_BASE_URL}/api/auth/create-platoon`,
    platoons: `${API_BASE_URL}/api/auth/platoons`,
  },
  proxy: {
    osrm: `${API_BASE_URL}/api/proxy/osrm`,
    overpass: `${API_BASE_URL}/api/proxy/overpass`,
  },
  lookups: `${API_BASE_URL}/api/lookups`,
};
