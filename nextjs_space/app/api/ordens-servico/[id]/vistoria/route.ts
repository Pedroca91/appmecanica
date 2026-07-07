export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const os = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!os) return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })

    const vistorias = await prisma.vistoria.findMany({
      where: { ordemServicoId: params.id },
      include: { fotos: true, avarias: true, pecasDefeito: true },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ vistorias })
  } catch (error) {
    console.error('[Vistoria] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar vistorias' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const os = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!os) return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })

    const body = await request.json()
    const { quilometragemEntrada, nivelCombustivel, observacoesGerais } = body

    const vistoria = await prisma.vistoria.create({
      data: {
        ordemServicoId: params.id,
        clienteId: os.clienteId,
        veiculoId: os.veiculoId,
        userId: session.user.id,
        tipo: 'entrada',
        quilometragemEntrada: quilometragemEntrada || null,
        nivelCombustivel: nivelCombustivel || null,
        observacoesGerais: observacoesGerais || null,
      }
    })

    return NextResponse.json({ vistoria }, { status: 201 })
  } catch (error) {
    console.error('[Vistoria] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar vistoria' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const body = await request.json()
    const { vistoriaId, quilometragemEntrada, nivelCombustivel, observacoesGerais, status } = body

    if (!vistoriaId) return NextResponse.json({ error: 'vistoriaId obrigatório' }, { status: 400 })

    const vistoria = await prisma.vistoria.findFirst({ where: { id: vistoriaId, ...tw } })
    if (!vistoria) return NextResponse.json({ error: 'Vistoria não encontrada' }, { status: 404 })

    // Não permitir edição se finalizada/assinada (exceto admin)
    if (['FINALIZADA', 'ASSINADA'].includes(vistoria.status) && (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Vistoria já finalizada. Não é possível editar.' }, { status: 400 })
    }

    const updateData: any = {}
    if (quilometragemEntrada !== undefined) updateData.quilometragemEntrada = quilometragemEntrada
    if (nivelCombustivel !== undefined) updateData.nivelCombustivel = nivelCombustivel
    if (observacoesGerais !== undefined) updateData.observacoesGerais = observacoesGerais
    if (status !== undefined) updateData.status = status

    const updated = await prisma.vistoria.update({
      where: { id: vistoriaId },
      data: updateData,
    })

    return NextResponse.json({ vistoria: updated })
  } catch (error) {
    console.error('[Vistoria] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar vistoria' }, { status: 500 })
  }
}
