export interface Comunicado {
  id: number;
  titulo: string | null;
  descricao: string | null;
  midiaTipo: "IMAGEM" | "VIDEO" | null;
  mime: string | null;
  url: string | null;
  createdAt: string;
  // só na lista do admin
  ativo?: boolean;
  lidos?: number;
  inicioEm?: string | null;
  fimEm?: string | null;
  perfis?: string[];
}
