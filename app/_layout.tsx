import React, { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { API_BASE_URL } from '../utils/config';

const HEALTH_URL = `${API_BASE_URL}/health`;
const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

export default function RootLayout() {
  const keepAliveTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Pre-warm the Render server immediately on app launch
    void fetch(HEALTH_URL, { method: 'GET' }).catch(() => {
      // Non-blocking; server may be cold-starting
    });

    // Periodic keep-alive while the app is open
    keepAliveTimer.current = setInterval(() => {
      void fetch(HEALTH_URL, { method: 'GET' }).catch(() => {
        // Non-blocking; server may be cold-starting
      });
    }, KEEP_ALIVE_INTERVAL_MS);

    return () => {
      if (keepAliveTimer.current) {
        clearInterval(keepAliveTimer.current);
        keepAliveTimer.current = null;
      }
    };
  }, []);

  return (
    <Stack
      screenOptions={{
        animation: 'none',
        headerShown: false,
      }}
    />
  );
}
