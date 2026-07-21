import ScienceDetailPage from '@/components/pages/ScienceDetailPage';

export default async function Page({ params }: { params: Promise<{ scienceId: string }> }) {
  const { scienceId } = await params;
  return <ScienceDetailPage scienceId={scienceId} />;
}
