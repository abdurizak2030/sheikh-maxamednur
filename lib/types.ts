export interface UserStats {
  totalListeningTime: number; // in seconds
  playedItems: Record<string, number>; // itemId -> playCount
  completedBooks: string[]; // bookId[]
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'user' | 'admin' | 'super_admin';
  isActive: boolean;
  avatarUrl?: string;
  favorites: string[];
  downloads: string[];
  createdAt: string;
  notifyNewLessons: boolean;
  language: 'so' | 'en' | 'ar';
  stats?: UserStats;
}

export interface Science {
  id: string;
  title: string;
  description: string;
  image: string; // Background visual themes: 'indigo' | 'emerald' | 'amber' etc.
}

export interface Book {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  scienceId: string;
  teacherName: string;
  pdfUrl?: string; // Optional PDF file link for downloading
}

export interface Lesson {
  id: string;
  title: string;
  audioUrl: string;
  duration: string;
  lessonNumber: number;
  bookId: string;
  videoUrl?: string; // Optional video file link
}

export interface NotificationLog {
  id: string;
  title: string;
  body: string;
  sender: string;
  type: 'announcement' | 'new_lesson';
  date: string;
}

export interface ContactMessage {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  body: string;
  status: 'open' | 'replied' | 'archived';
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface Album {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  images: string[];
  createdAt: string;
}

// Client Playback state tracking
export interface PlaybackState {
  isPlaying: boolean;
  activeTrack: {
    id: string;
    title: string;
    subtitle: string;
    audioUrl: string;
    duration: string;
    progressSec: number;
    durationSec: number;
    bookId?: string;
  } | null;
  speed: 0.5 | 1 | 1.25 | 1.5 | 2;
  sleepTimerRemaining: number | null; // minutes remaining or null
}

export interface SystemMetrics {
  totalUsers: number;
  totalAdmins: number;
  totalBooks: number;
  totalLessons: number;
  totalDownloads: number;
  totalAlbums: number;
  mostPlayed: { title: string; plays: number }[];
  booksDistribution: { name: string; books: number }[];
}
