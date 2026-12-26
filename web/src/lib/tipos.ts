/* Tipos das tabelas do banco (prefixo ibnm_) */
export type Devocional = { id: string; data: string; titulo: string; versiculo: string; referencia: string; texto: string; autor: string; imagem?: string; publicado: boolean };

export type Evento = {
  id: string; titulo: string; descricao: string; categoria: string; data?: string | null; hora?: string | null; hora_fim?: string | null;
  local: string; recorrente: boolean; dia_semana?: number | null; imagem?: string; destaque?: boolean; publicado: boolean;
  inscricao?: boolean; vagas?: number | null; valor?: number | null; inscricao_ate?: string | null; liturgia?: string; link?: string;
};

export type Aviso = { id: string; titulo: string; texto: string; urgencia: 'normal' | 'importante' | 'urgente'; publicado: boolean; expira_em?: string | null; imagem?: string; link?: string; fixado?: boolean; criado_em: string };

export type Palavra = { id: string; titulo: string; autor: string; resumo: string; texto: string; data: string; imagem?: string; publicado: boolean };

export type Sermao = {
  id: string; titulo: string; serie: string; pregador: string; data: string; youtube: string; audio: string; capa: string;
  resumo: string; texto_base: string; notas: string; perguntas: string; duracao_min: number; visualizacoes: number; destaque: boolean; publicado: boolean;
  roteiro?: string; evento_em?: string | null;
};

export type Curso = { id: string; titulo: string; descricao: string; categoria: string; imagem: string; professor: string; carga_horaria: number; certificado: boolean; publico: string; ordem: number; ativo: boolean };
export type Aula = { id: string; curso_id: string; titulo: string; ordem: number; conteudo: string; youtube: string; arquivo: string; duracao_min: number; quiz: { p: string; op: string[]; certa: number }[]; publicado: boolean };
export type Cuidado = { id: string; user_id: string; nome: string; telefone: string; humor: string; mensagem: string; quer_contato: boolean; status: string; atendido_por: string; observacao: string; criado_em: string };
export type Agendamento = { id: string; user_id: string; nome: string; telefone: string; assunto: string; data: string; periodo: string; hora?: string | null; mensagem: string; status: string; resposta: string; criado_em: string };
export type MensagemCaixa = { id: string; titulo: string; corpo: string; link: string; icone: string; lida: boolean; criado_em: string };
export type GrupoPost = { id: string; grupo_id: string; user_id: string; nome: string; texto: string; fixado: boolean; criado_em: string };

export type Oracao = { id: string; user_id: string; nome: string; pedido: string; privado: boolean; anonimo: boolean; apoios: number; status: string; resposta: string; testemunho: string; criado_em: string };

export type Grupo = { id: string; nome: string; tipo: string; descricao: string; lider_nome: string; lider_id?: string | null; whatsapp: string; dia_semana?: number | null; hora?: string; local: string; imagem: string; icone: string; ativo: boolean; ordem: number };

export type Campanha = { id: string; titulo: string; descricao: string; meta: number; arrecadado: number; imagem: string; inicio: string; fim?: string | null; ativa: boolean };

export type Album = { id: string; titulo: string; descricao: string; data: string; capa: string; publicado: boolean };
export type Foto = { id: string; album_id: string; url: string; legenda: string; ordem: number };

export type Perfil = {
  id: string; nome: string; email: string; telefone: string; nascimento?: string | null; casamento?: string | null; endereco: string; numero: string; bairro: string; cidade: string; cep: string;
  foto_url: string; is_adm: boolean; batismo?: string | null; ministerio?: string; estado_civil?: string; membro_desde?: string | null; situacao?: string; matricula?: string; prefs?: Record<string, unknown>;
};

export type Aniversariante = { id: string; nome: string; dia: number; foto: string };

export type Notificacao = { id: string; titulo: string; corpo: string; link: string; icone: string; criado_em: string };

export type Oferta = { id: string; valor: number; tipo: string; status: string; criado_em: string; campanha_id?: string | null; observacao?: string };

export type Escala = { id: string; grupo_id: string; titulo: string; data: string; hora: string; observacao: string; publicado: boolean };
export type EscalaPessoa = { id: string; escala_id: string; user_id: string; nome: string; funcao: string; confirmado: boolean; pediu_troca: boolean };
