import type { Metadata } from 'next';
import UiFonts from '../../_components/UiFonts';
import ControlPanel from './ControlPanel';

export const metadata: Metadata = {
  title: 'Panel de overlay · G22 Scores',
  robots: { index: false, follow: false },
};

export default async function OverlayControlPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <><UiFonts /><ControlPanel id={decodeURIComponent(id)} /></>;
}
