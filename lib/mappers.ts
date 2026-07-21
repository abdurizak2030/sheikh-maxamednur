// Maps snake_case Postgres rows to the camelCase shapes the frontend expects.
// This keeps the REST API contract identical to before.
// NOTE: users no longer live in Postgres (see lib/firestoreUsers.ts) — the
// remaining mappers below are for the still-unmigrated verticals only
// (sciences, books, albums, notifications, messages).

export function mapScience(row: any) {
  if (!row) return row;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    image: row.image,
  };
}

export function mapBook(row: any) {
  if (!row) return row;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    coverImage: row.cover_image,
    scienceId: row.science_id,
    teacherName: row.teacher_name,
    pdfUrl: row.pdf_url || undefined,
  };
}

export function mapLesson(row: any) {
  if (!row) return row;
  return {
    id: row.id,
    title: row.title,
    audioUrl: row.audio_url,
    duration: row.duration,
    lessonNumber: row.lesson_number,
    bookId: row.book_id,
    videoUrl: row.video_url || undefined,
  };
}

export function mapAlbum(row: any) {
  if (!row) return row;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    coverImage: row.cover_image,
    images: row.images || [],
    createdAt: row.created_at,
  };
}

export function mapNotification(row: any) {
  if (!row) return row;
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    sender: row.sender_name,
    type: row.type || 'announcement',
    date: row.created_at,
  };
}

export function mapMessage(row: any) {
  if (!row) return row;
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    subject: row.subject,
    body: row.body,
    status: row.status,
    adminReply: row.admin_reply || undefined,
    repliedAt: row.replied_at || undefined,
    createdAt: row.created_at,
  };
}
