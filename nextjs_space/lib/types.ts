// Tipos para Sistema de Orçamentos - Oficina Mecânica
import { StatusOrcamento, StatusOS, PrioridadeOS, StatusVistoria } from '@prisma/client'

export interface Cliente {
  id: string
  userId: string
  nome: string
  telefone?: string | null
  email?: string | null
  cpfCnpj?: string | null
  endereco?: string | null
  observacoes?: string | null
  ativo: boolean
  createdAt: Date | string
  updatedAt: Date | string
  veiculos?: Veiculo[]
  orcamentos?: Orcamento[]
  _count?: { orcamentos: number; veiculos: number }
}

export interface Veiculo {
  id: string
  userId: string
  clienteId: string
  placa?: string | null
  marca?: string | null
  modelo: string
  ano?: string | null
  cor?: string | null
  quilometragem?: string | null
  observacoes?: string | null
  ativo: boolean
  createdAt: Date | string
  updatedAt: Date | string
  cliente?: Cliente
  orcamentos?: Orcamento[]
  _count?: { orcamentos: number }
}

export interface Oficina {
  id: string
  nome: string
  endereco?: string
  telefone?: string
  email?: string
  cnpj?: string
  logoPath?: string
  corPrimaria?: string
  corSecundaria?: string
  prazoValidadePadrao: number
  observacoesPadrao?: string
  createdAt: Date
  updatedAt: Date
}

export interface ItemServico {
  id?: string
  orcamentoId?: string
  descricao: string
  quantidade: number
  valorUnitario: number
  subtotal: number
}

export interface ItemPeca {
  id?: string
  orcamentoId?: string
  descricao: string
  quantidade: number
  valorUnitario: number
  subtotal: number
}

export interface Orcamento {
  id: string
  numero: string
  clienteNome: string
  clienteTelefone?: string
  clienteEmail?: string
  veiculoModelo: string
  veiculoPlaca?: string
  clienteId?: string | null
  veiculoId?: string | null
  valorMaoObra: number
  prazoValidade: number
  observacoes?: string
  subtotalServicos: number
  subtotalPecas: number
  valorTotal: number
  status: StatusOrcamento
  publicToken?: string | null
  aprovadoEm?: Date | null
  aprovadoPor?: string | null
  comentarioCliente?: string | null
  createdAt: Date
  updatedAt: Date
  servicos?: ItemServico[]
  pecas?: ItemPeca[]
  cliente?: Cliente | null
  veiculo?: Veiculo | null
}

export interface OrcamentoForm {
  clienteNome: string
  clienteTelefone: string
  clienteEmail: string
  veiculoModelo: string
  veiculoPlaca: string
  valorMaoObra: string
  prazoValidade: number
  observacoes: string
  servicos: ItemServico[]
  pecas: ItemPeca[]
}

export interface Pagamento {
  id: string
  orcamentoId: string
  valorRecebido: number
  dataRecebimento: Date
  metodoPagamento: string
  observacoes?: string
  createdAt: Date
  updatedAt: Date
}

export interface DashboardStats {
  totalOrcamentos: number
  valorTotal: number
  orcamentosPendentes: number
  orcamentosAprovados: number
  orcamentosRejeitados: number
}

// Ordens de Serviço
export interface OrdemServico {
  id: string
  userId: string
  numero: string
  clienteId: string
  veiculoId: string
  orcamentoId?: string | null
  titulo: string
  descricaoProblema?: string | null
  diagnostico?: string | null
  observacoes?: string | null
  status: StatusOS
  prioridade: PrioridadeOS
  dataEntrada: Date | string
  dataPrevisaoEntrega?: Date | string | null
  dataEntrega?: Date | string | null
  valorPrevisto?: number | null
  valorFinal?: number | null
  tecnicoResponsavel?: string | null
  acessoriosRecebidos?: string | null
  publicToken?: string | null
  createdAt: Date | string
  updatedAt: Date | string
  cliente?: Cliente
  veiculo?: Veiculo
  orcamento?: Orcamento | null
  vistorias?: Vistoria[]
  fotosVistoria?: FotoVistoria[]
  avarias?: Avaria[]
  pecasDefeito?: PecaDefeito[]
  _count?: { vistorias: number; fotosVistoria: number; avarias: number; pecasDefeito: number }
}

export interface Vistoria {
  id: string
  ordemServicoId: string
  clienteId: string
  veiculoId: string
  userId: string
  tipo: string
  quilometragemEntrada?: string | null
  nivelCombustivel?: string | null
  observacoesGerais?: string | null
  status: StatusVistoria
  createdAt: Date | string
  updatedAt: Date | string
  fotos?: FotoVistoria[]
  avarias?: Avaria[]
  pecasDefeito?: PecaDefeito[]
}

export interface FotoVistoria {
  id: string
  vistoriaId?: string | null
  ordemServicoId: string
  url: string
  signedUrl?: string
  tipoArquivo?: string | null
  categoria: string
  descricao?: string | null
  visivelCliente: boolean
  createdAt: Date | string
}

export interface Avaria {
  id: string
  vistoriaId: string
  ordemServicoId: string
  fotoId?: string | null
  tipo: string
  local: string
  gravidade: string
  descricao?: string | null
  createdAt: Date | string
  updatedAt: Date | string
  foto?: FotoVistoria | null
}

export interface PecaDefeito {
  id: string
  ordemServicoId: string
  vistoriaId?: string | null
  fotoId?: string | null
  nomePeca: string
  codigoPeca?: string | null
  localizacao?: string | null
  descricaoDefeito?: string | null
  status: string
  itemPecaOrcamentoId?: string | null
  createdAt: Date | string
  updatedAt: Date | string
  foto?: FotoVistoria | null
}

export const STATUS_OS_LABELS: Record<string, string> = {
  ABERTA: 'Aberta',
  EM_DIAGNOSTICO: 'Em diagnóstico',
  AGUARDANDO_ORCAMENTO: 'Aguardando orçamento',
  AGUARDANDO_APROVACAO: 'Aguardando aprovação',
  EM_EXECUCAO: 'Em execução',
  AGUARDANDO_PECA: 'Aguardando peça',
  PRONTA: 'Pronta',
  ENTREGUE: 'Entregue',
  CANCELADA: 'Cancelada',
}

export const PRIORIDADE_OS_LABELS: Record<string, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  URGENTE: 'Urgente',
}

export const CATEGORIAS_FOTO = [
  'Frente', 'Traseira', 'Lateral esquerda', 'Lateral direita',
  'Teto', 'Interior', 'Painel', 'Porta-malas', 'Motor',
  'Rodas', 'Pneus', 'Placa', 'Peça com defeito', 'Avaria', 'Outros'
]

export const TIPOS_AVARIA = [
  'Arranhão', 'Amassado', 'Trincado', 'Quebrado',
  'Peça faltando', 'Mancha', 'Desgaste', 'Outro'
]

export const LOCAIS_AVARIA = [
  'Para-choque dianteiro', 'Para-choque traseiro', 'Capô',
  'Porta dianteira esquerda', 'Porta dianteira direita',
  'Porta traseira esquerda', 'Porta traseira direita',
  'Paralama', 'Teto', 'Porta-malas', 'Retrovisor',
  'Roda', 'Pneu', 'Vidro', 'Farol', 'Lanterna',
  'Interior', 'Motor', 'Outros'
]

export const ACESSORIOS_VEICULO = [
  'Chave reserva', 'Manual', 'Documento', 'Macaco', 'Estepe',
  'Triângulo', 'Rádio/multimídia', 'Tapetes', 'Outros'
]

export { StatusOrcamento, StatusOS, PrioridadeOS, StatusVistoria }