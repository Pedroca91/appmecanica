export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { downloadFile } from '@/lib/s3'

// GET - Buscar OS por token público (SEM autenticação)
export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const os = await prisma.ordemServico.findFirst({
      where: { publicToken: params.token },
      include: {
        cliente: { select: { nome: true, telefone: true } },
        veiculo: { select: { modelo: true, placa: true, marca: true, ano: true, cor: true } },
        orcamento: {
          select: { 
            numero: true, 
            valorTotal: true, 
            status: true,
            publicToken: true,
            servicos: { select: { descricao: true, quantidade: true, valorUnitario: true, subtotal: true } },
            pecas: { select: { descricao: true, quantidade: true, valorUnitario: true, subtotal: true } },
          }
        },
        vistorias: {
          select: {
            quilometragemEntrada: true,
            nivelCombustivel: true,
            observacoesGerais: true,
            status: true,
          }
        },
        fotosVistoria: {
          where: { visivelCliente: true },
          select: { id: true, url: true, categoria: true, descricao: true, createdAt: true },
          orderBy: { createdAt: 'desc' }
        },
        avarias: {
          select: { tipo: true, local: true, gravidade: true, descricao: true }
        },
        pecasDefeito: {
          select: { nomePeca: true, localizacao: true, descricaoDefeito: true, status: true }
        },
      }
    })

    if (!os) {
      return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })
    }

    // Buscar oficina com branding completo
    const oficina = os.oficinaId
      ? await prisma.oficina.findUnique({
          where: { id: os.oficinaId },
          select: { nome: true, telefone: true, whatsapp: true, endereco: true, email: true, corPrimaria: true, corSecundaria: true, corFundo: true, corTexto: true, logoPath: true }
        })
      : await prisma.oficina.findFirst({
          where: { userId: os.userId },
          select: { nome: true, telefone: true, whatsapp: true, endereco: true, email: true, corPrimaria: true, corSecundaria: true, corFundo: true, corTexto: true, logoPath: true }
        })

    // Gerar URLs assinadas para fotos visíveis ao cliente
    const fotosWithUrls = await Promise.all(
      os.fotosVistoria.map(async (foto) => {
        try {
          const signedUrl = await downloadFile(foto.url)
          return { ...foto, signedUrl }
        } catch {
          return { ...foto, signedUrl: '' }
        }
      })
    )

    // Logo da oficina
    let logoUrl = null
    if (oficina?.logoPath) {
      try { logoUrl = await downloadFile(oficina.logoPath) } catch { /* ignore */ }
    }

    // Dados do orçamento vinculado (apenas o necessário para o cliente)
    let orcamentoPublico = null
    if (os.orcamento) {
      orcamentoPublico = {
        numero: os.orcamento.numero,
        status: os.orcamento.status,
        valorTotal: os.orcamento.valorTotal,
        publicToken: os.orcamento.publicToken,
        servicos: os.orcamento.servicos.map(s => ({
          descricao: s.descricao,
          quantidade: s.quantidade,
          valorUnitario: s.valorUnitario,
          subtotal: s.subtotal,
        })),
        pecas: os.orcamento.pecas.map(p => ({
          descricao: p.descricao,
          quantidade: p.quantidade,
          valorUnitario: p.valorUnitario,
          subtotal: p.subtotal,
        })),
      }
    }

    return NextResponse.json({
      os: {
        numero: os.numero,
        titulo: os.titulo,
        status: os.status,
        prioridade: os.prioridade,
        dataEntrada: os.dataEntrada,
        dataPrevisaoEntrega: os.dataPrevisaoEntrega,
        dataEntrega: os.dataEntrega,
        descricaoProblema: os.descricaoProblema,
        diagnostico: os.diagnostico,
        valorPrevisto: os.valorPrevisto,
        valorFinal: os.valorFinal,
        cliente: os.cliente,
        veiculo: os.veiculo,
        vistoria: os.vistorias[0] || null,
        fotos: fotosWithUrls,
        avarias: os.avarias,
        pecasDefeito: os.pecasDefeito,
        orcamento: orcamentoPublico,
        aprovadoEm: os.aprovadoEm,
        aprovadoPor: os.aprovadoPor,
        comentarioCliente: os.comentarioCliente,
      },
      oficina: oficina ? { ...oficina, logoUrl, logoPath: undefined } : null,
    })
  } catch (error) {
    console.error('[OS Pública] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar OS' }, { status: 500 })
  }
}

// POST - Aprovar/Reprovar OS pelo cliente (via link público)
export async function POST(request: NextRequest, { params }: { params: { token: string } }) {
  try {
    const os = await prisma.ordemServico.findFirst({
      where: { publicToken: params.token },
      select: { id: true, status: true, aprovadoEm: true }
    })

    if (!os) {
      return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })
    }

    // Só permite aprovação em status AGUARDANDO_APROVACAO
    if (os.status !== 'AGUARDANDO_APROVACAO') {
      return NextResponse.json({ error: 'Esta OS não está aguardando aprovação' }, { status: 400 })
    }

    if (os.aprovadoEm) {
      return NextResponse.json({ error: 'Esta OS já foi respondida pelo cliente' }, { status: 400 })
    }

    const body = await request.json()
    const { acao, comentario, nomeCliente } = body

    if (!acao || !['aprovar', 'reprovar'].includes(acao)) {
      return NextResponse.json({ error: 'Ação inválida' }, { status: 400 })
    }

    // Capturar IP e dispositivo
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'desconhecido'
    const userAgent = request.headers.get('user-agent') || 'desconhecido'

    const novoStatus = acao === 'aprovar' ? 'EM_EXECUCAO' : 'CANCELADA'

    await prisma.ordemServico.update({
      where: { id: os.id },
      data: {
        status: novoStatus as any,
        aprovadoEm: new Date(),
        aprovadoPor: nomeCliente || 'Cliente',
        aprovadoIP: ip,
        aprovadoDispositivo: userAgent,
        comentarioCliente: comentario || null,
      }
    })

    // Se aprovar, também atualizar o orçamento vinculado
    if (acao === 'aprovar') {
      const osCompleta = await prisma.ordemServico.findUnique({ where: { id: os.id }, select: { orcamentoId: true } })
      if (osCompleta?.orcamentoId) {
        await prisma.orcamento.update({
          where: { id: osCompleta.orcamentoId },
          data: {
            status: 'APROVADO',
            aprovadoEm: new Date(),
            aprovadoPor: nomeCliente || 'Cliente',
            aprovadoIP: ip,
            aprovadoDispositivo: userAgent,
            comentarioCliente: comentario || null,
          }
        })
      }
    }

    return NextResponse.json({ 
      message: acao === 'aprovar' ? 'Serviço aprovado com sucesso!' : 'Serviço reprovado. A oficina será notificada.',
      novoStatus 
    })
  } catch (error) {
    console.error('[OS Pública Aprovação] Erro:', error)
    return NextResponse.json({ error: 'Erro ao processar resposta' }, { status: 500 })
  }
}
