'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Science, Book, Lesson, Album } from '@/lib/types';
import { api } from '@/lib/apiClient';

interface DataContextValue {
  sciences: Science[];
  books: Book[];
  lessons: Lesson[];
  albums: Album[];
  loading: boolean;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [sciences, setSciences] = useState<Science[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [sci, bks, les, alb] = await Promise.all([
        api.get<Science[]>('/api/sciences'),
        api.get<Book[]>('/api/books'),
        api.get<Lesson[]>('/api/lessons'),
        api.get<Album[]>('/api/albums'),
      ]);
      setSciences(sci);
      setBooks(bks);
      setLessons(les);
      setAlbums(alb);
    } catch (e) {
      console.warn('Could not load content library:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <DataContext.Provider value={{ sciences, books, lessons, albums, loading, refresh }}>
      {children}
    </DataContext.Provider>
  );
}
