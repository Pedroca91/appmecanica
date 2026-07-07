export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }
    const tw = tenantWhere(session)

    const veiculo = await prisma.veiculo.findFirst({
      where: { id: params.id, ...tw },
      include: {
        cliente: true,
        orcamentos: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: { select: { orcamentos: true } }
      }
    })

    if (!veiculo) {
      return NextResponse.json({ error: 'Veículo não encontrado' }, { status: 404 })
    }

    return NextResponse.json({ veiculo })
  } catch (error) {
    console.error('[Veículos] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar veículo' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }
    const tw = tenantWhere(session)
    const body = await request.json()

    const existing = await prisma.veiculo.findFirst({ where: { id: params.id, ...tw } })
    if (!existing) {
      return NextResponse.json({ error: 'Veículo não encontrado' }, { status: 404 })
    }

    const veiculo = await prisma.veiculo.update({
      where: { id: params.id },
      data: {
        placa: body.placa?.trim().toUpperCase() ?? existing.placa,
        marca: body.marca?.trim() ?? existing.marca,
        modelo: body.modelo?.trim() || existing.modelo,
        ano: body.ano?.trim() ?? existing.ano,
        cor: body.cor?.trim() ?? existing.cor,
        quilometragem: body.quilometragem?.trim() ?? existing.quilometragem,
        observacoes: body.observacoes?.trim() ?? existing.observacoes,
        ...(body.clienteId && { clienteId: body.clienteId }),
      }
    })

    return NextResponse.json({ veiculo })
  } catch (error) {
    console.error('[Veículos] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar veículo' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }
    const tw = tenantWhere(session)

    const existing = await prisma.veiculo.findFirst({ where: { id: params.id, ...tw } })
    if (!existing) {
      return NextResponse.json({ error: 'Veículo não encontrado' }, { status: 404 })
    }

    // Soft delete
    await prisma.veiculo.update({
      where: { id: params.id },
      data: { ativo: false }
    })

    return NextResponse.json({ message: 'Veículo inativado com sucesso' })
  } catch (error) {
    console.error('[Veículos] Erro ao inativar:', error)
    return NextResponse.json({ error: 'Erro ao inativar veículo' }, { status: 500 })
  }
}
