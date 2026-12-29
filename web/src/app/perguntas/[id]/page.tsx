'use client';
import { useParams } from 'next/navigation';
import { Cabecalho } from '@/components/ui';
import { Perguntas } from '@/components/ebd/Perguntas';
export default function Pagina(){const {id}=useParams<{id:string}>();return <><Cabecalho titulo="Perguntas do evento" sub="As perguntas são revisadas antes de aparecer." grande/><Perguntas evento={id}/></>;}
