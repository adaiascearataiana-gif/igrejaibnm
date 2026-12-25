/* Configuração fixa do app — IGREJA BATISTA EM NOVA METRÓPOLE (IBNM 3.0) */
export const CFG = {
  SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://whtbzermbyuxicswyvsy.supabase.co',
  SUPABASE_KEY: process.env.NEXT_PUBLIC_SUPABASE_KEY || 'sb_publishable_LJNCmi7jUYP9AIAtlMwsnw_q1Wjex5h',
  VERSAO: '3.0.0',
  NOME: 'Igreja Batista em Nova Metrópole',
  SIGLA: 'IBNM',
  FUSO: 'America/Fortaleza',
  CORES: { verde: '#018f7f', petroleo: '#01798a', azul: '#005d98', claro: '#7ff0dc' },
};

export type Horario = { dia: string; hora: string; titulo: string };
export type Congregacao = { nome: string; endereco?: string; horario?: string };

export type ConfigIgreja = {
  nome: string; sigla: string; pastor: string;
  endereco: string; numero: string; bairro: string; cidade: string; uf: string; cep: string;
  telefone: string; whatsapp: string; email: string; boas_vindas: string;
  horarios: Horario[];
  links: { instagram?: string; youtube?: string; facebook?: string; site?: string; maps?: string };
  pix: { chave: string; tipo: string; nome: string; cidade: string; mensagem?: string };
  oferta: { ativa: boolean; tipos: string[]; texto?: string };
  radio: { ativa: boolean; modo?: string; ao_vivo?: boolean; nome?: string; slogan?: string; url?: string; capa?: string; mensagem?: string; fuso?: string; playlist_padrao?: string };
  aovivo?: { ativo?: boolean; youtube?: string; titulo?: string; texto?: string };
  congregacoes?: Congregacao[];
};

export const CONFIG_PADRAO: ConfigIgreja = {
  nome: CFG.NOME, sigla: CFG.SIGLA, pastor: '',
  endereco: '', numero: '', bairro: 'Nova Metrópole', cidade: 'Caucaia', uf: 'CE', cep: '',
  telefone: '', whatsapp: '', email: '', boas_vindas: 'Que bom ter você aqui!',
  horarios: [],
  links: {},
  pix: { chave: '', tipo: 'telefone', nome: 'IGREJA BATISTA EM NOVA METROPOLE', cidade: 'CAUCAIA' },
  oferta: { ativa: true, tipos: ['Dízimo', 'Oferta', 'Missões'] },
  radio: { ativa: false },
};
