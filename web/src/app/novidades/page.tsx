'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
export default function Novidades() { const r = useRouter(); useEffect(() => { r.replace('/caixa'); }, [r]); return null; }
