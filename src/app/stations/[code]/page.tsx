import { StationBoardView } from '@/components/stations/StationBoardView';

export default async function StationBoardDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <StationBoardView initialCode={code} />;
}
