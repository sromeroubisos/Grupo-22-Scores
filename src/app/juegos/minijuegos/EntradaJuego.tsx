'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import { entrar } from './primera/entrada';

/** La tarjeta de un juego que se abre al tocarla. Sin JavaScript, o en una pestaña nueva, es un enlace común. */
export default function EntradaJuego({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
    const router = useRouter();
    const open = (e: MouseEvent<HTMLAnchorElement>) => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const img = [...e.currentTarget.querySelectorAll('img')].pop(); if (!img) return;
        e.preventDefault(); entrar(img, () => router.push(href));
    };
    return <Link href={href} className={className} onClick={open}>{children}</Link>;
}
