import BookDetailPage from '@/components/pages/BookDetailPage';

export default async function Page({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  return <BookDetailPage bookId={bookId} />;
}
