// /awards: lleva a la edición publicada. Hoy hay una sola (Salida 22); Corner Corto
// quedó fuera de esta temporada (`hidden` en la configuración).

import { redirect } from 'next/navigation';

import { AWARD_EDITIONS } from '@/lib/awards/config';

export default function AwardsIndexPage() {
    const published = AWARD_EDITIONS.find((edition) => !edition.hidden) ?? AWARD_EDITIONS[0];
    redirect(`/awards/${published.slug}`);
}
