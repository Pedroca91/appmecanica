export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { downloadFile } from '@/lib/s3'

// GET - Buscar orçamento por token público (SEM autenticação)
export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const orcamento = await prisma.orcamento.findFirst({
      where: { publicToken: params.token },
      include: {
        cliente: { select: { nome: true, telefone: true } },
        veiculo: { select: { modelo: true, placa: true, marca: true, ano: true, cor: true } },
        servicos: { select: { descricao: true, quantidade: true, valorUnitario: true, subtotal: true } },
        pecas: { select: { descricao: true, quantidade: true, valorUnitario: true, subtotal: true } },
      }
    })

    if (!orcamento) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 })
    }

    // Buscar oficina com branding
    const oficina = orcamento.oficinaId
      ? await prisma.oficina.findUnique({
          where: { id: orcamento.oficinaId },
          select: { nome: true, telefone: true, whatsapp: true, endereco: true, email: true, corPrimaria: true, corSecundaria: true, corFundo: true, corTexto: true, logoPath: true }
        })
      : await prisma.oficina.findFirst({
          where: { userId: orcamento.userId },
          select: { nome: true, telefone: true, whatsapp: true, endereco: true, email: true, corPrimaria: true, corSecundaria: true, corFundo: true, corTexto: true, logoPath: true }
        })

    let logoUrl = null
    if (oficina?.logoPath) {
      try { logoUrl = await downloadFile(oficina.logoPath) } catch { /* ignore */ }
    }

    return NextResponse.json({
      orcamento: {
        numero: orcamento.numero,
        status: orcamento.status,
        clienteNome: orcamento.cliente?.nome || orcamento.clienteNome,
        clienteTelefone: orcamento.cliente?.telefone || orcamento.clienteTelefone,
        veiculoModelo: orcamento.veiculo?.modelo || orcamento.veiculoModelo,
        veiculoPlaca: orcamento.veiculo?.placa || orcamento.veiculoPlaca,
        veiculo: orcamento.veiculo,
        valorTotal: orcamento.valorTotal,
        subtotalServicos: orcamento.subtotalServicos,
        subtotalPecas: orcamento.subtotalPecas,
        valorMaoObra: orcamento.valorMaoObra,
        prazoValidade: orcamento.prazoValidade,
        observacoes: orcamento.observacoes,
        servicos: orcamento.servicos,
        pecas: orcamento.pecas,
        createdAt: orcamento.createdAt,
        aprovadoEm: orcamento.aprovadoEm,
        aprovadoPor: orcamento.aprovadoPor,
        comentarioCliente: orcamento.comentarioCliente,
      },
      oficina: oficina ? { ...oficina, logoUrl, logoPath: undefined } : null,
    })
  } catch (error) {
    console.error('[Orçamento Público] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar orçamento' }, { status: 500 })
  }
}

// POST - Aprovar/Reprovar orçamento pelo cliente (via link público)
export async function POST(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const orcamento = await prisma.orcamento.findFirst({
      where: { publicToken: params.token },
      select: { id: true, status: true, aprovadoEm: true }
    })

    if (!orcamento) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 })
    }

    // Só permite aprovação em status PENDENTE ou ENVIADO
    if (!['PENDENTE', 'ENVIADO'].includes(orcamento.status)) {
      return NextResponse.json({ error: 'Este orçamento não pode mais ser alterado' }, { status: 400 })
    }

    if (orcamento.aprovadoEm) {
      return NextResponse.json({ error: 'Este orçamento já foi respondido pelo cliente' }, { status: 400 })
    }

    const body = await request.json()
    const { acao, comentario, nomeCliente } = body

    if (!acao || !['aprovar', 'reprovar'].includes(acao)) {
      return NextResponse.json({ error: 'Ação inválida' }, { status: 400 })
    }

    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'desconhecido'
    const userAgent = request.headers.get('user-agent') || 'desconhecido'

    const novoStatus = acao === 'aprovar' ? 'APROVADO' : 'REPROVADO'

    await prisma.orcamento.update({
      where: { id: orcamento.id },
      data: {
        status: novoStatus as any,
        aprovadoEm: new Date(),
        aprovadoPor: nomeCliente || 'Cliente',
        aprovadoIP: ip,
        aprovadoDispositivo: userAgent,
        comentarioCliente: comentario || null,
      }
    })

    return NextResponse.json({ 
      message: acao === 'aprovar' ? 'Orçamento aprovado com sucesso!' : 'Orçamento reprovado. A oficina será notificada.',
      novoStatus 
    })
  } catch (error) {
    console.error('[Orçamento Público Aprovação] Erro:', error)
    return NextResponse.json({ error: 'Erro ao processar resposta' }, { status: 500 })
  }
}
