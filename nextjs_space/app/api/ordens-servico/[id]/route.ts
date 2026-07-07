export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'
import { downloadFile } from '@/lib/s3'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)

    const ordemServico = await prisma.ordemServico.findFirst({
      where: { id: params.id, ...tw },
      include: {
        cliente: true,
        veiculo: true,
        orcamento: {
          include: {
            servicos: true,
            pecas: true,
            pagamentos: true,
          }
        },
        vistorias: {
          include: {
            fotos: true,
            avarias: true,
            pecasDefeito: true,
          },
          orderBy: { createdAt: 'desc' }
        },
        fotosVistoria: { orderBy: { createdAt: 'desc' } },
        avarias: {
          include: { foto: true },
          orderBy: { createdAt: 'desc' }
        },
        pecasDefeito: {
          include: { foto: true },
          orderBy: { createdAt: 'desc' }
        },
      }
    })

    if (!ordemServico) {
      return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })
    }

    // Generate signed URLs for photos
    const fotosWithUrls = await Promise.all(
      ordemServico.fotosVistoria.map(async (foto) => {
        try {
          const signedUrl = await downloadFile(foto.url)
          return { ...foto, signedUrl }
        } catch {
          return { ...foto, signedUrl: '' }
        }
      })
    )

    return NextResponse.json({
      ordemServico: {
        ...ordemServico,
        fotosVistoria: fotosWithUrls
      }
    })
  } catch (error) {
    console.error('[OS] Erro ao buscar:', error)
    return NextResponse.json({ error: 'Erro ao buscar OS' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const body = await request.json()

    const existing = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!existing) {
      return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })
    }

    const { titulo, descricaoProblema, diagnostico, observacoes, status,
      prioridade, dataPrevisaoEntrega, dataEntrega, valorPrevisto, valorFinal,
      tecnicoResponsavel, acessoriosRecebidos, clienteId, veiculoId } = body

    const updateData: any = {}
    if (titulo !== undefined) updateData.titulo = titulo
    if (descricaoProblema !== undefined) updateData.descricaoProblema = descricaoProblema
    if (diagnostico !== undefined) updateData.diagnostico = diagnostico
    if (observacoes !== undefined) updateData.observacoes = observacoes
    if (status !== undefined) updateData.status = status
    if (prioridade !== undefined) updateData.prioridade = prioridade
    if (dataPrevisaoEntrega !== undefined) updateData.dataPrevisaoEntrega = dataPrevisaoEntrega ? new Date(dataPrevisaoEntrega) : null
    if (dataEntrega !== undefined) updateData.dataEntrega = dataEntrega ? new Date(dataEntrega) : null
    if (valorPrevisto !== undefined) updateData.valorPrevisto = valorPrevisto ? parseFloat(valorPrevisto) : null
    if (valorFinal !== undefined) updateData.valorFinal = valorFinal ? parseFloat(valorFinal) : null
    if (tecnicoResponsavel !== undefined) updateData.tecnicoResponsavel = tecnicoResponsavel
    if (acessoriosRecebidos !== undefined) updateData.acessoriosRecebidos = JSON.stringify(acessoriosRecebidos)
    if (clienteId !== undefined) updateData.clienteId = clienteId
    if (veiculoId !== undefined) updateData.veiculoId = veiculoId

    // Set dataEntrega automatically when status changes to ENTREGUE
    if (status === 'ENTREGUE' && !existing.dataEntrega) {
      updateData.dataEntrega = new Date()
    }

    const ordemServico = await prisma.ordemServico.update({
      where: { id: params.id },
      data: updateData,
      include: {
        cliente: { select: { id: true, nome: true } },
        veiculo: { select: { id: true, modelo: true, placa: true } },
      }
    })

    return NextResponse.json({ ordemServico })
  } catch (error) {
    console.error('[OS] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar OS' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const existing = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!existing) {
      return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })
    }

    // Only allow deletion of ABERTA or CANCELADA OS
    if (!['ABERTA', 'CANCELADA'].includes(existing.status)) {
      return NextResponse.json({ error: 'Só é possível excluir OS com status Aberta ou Cancelada' }, { status: 400 })
    }

    await prisma.ordemServico.delete({ where: { id: params.id } })
    return NextResponse.json({ message: 'OS excluída com sucesso' })
  } catch (error) {
    console.error('[OS] Erro ao excluir:', error)
    return NextResponse.json({ error: 'Erro ao excluir OS' }, { status: 500 })
  }
}
