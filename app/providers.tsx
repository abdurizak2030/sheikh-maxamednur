'use client';

import React from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { DataProvider } from '@/contexts/DataContext';
import { PlayerProvider } from '@/contexts/PlayerContext';
import { ToastProvider } from '@/components/ToastProvider';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <PlayerProvider>{children}</PlayerProvider>
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
