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

    const cliente = await prisma.cliente.findFirst({
      where: { id: params.id, ...tw },
      include: {
        veiculos: { where: { ativo: true }, orderBy: { modelo: 'asc' } },
        orcamentos: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { servicos: true, pecas: true, pagamentos: true }
        },
        _count: { select: { orcamentos: true, veiculos: true } }
      }
    })

    if (!cliente) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 })
    }

    // Calcular total gasto
    const totais = await prisma.orcamento.aggregate({
      where: { clienteId: params.id },
      _sum: { valorTotal: true },
      _count: true
    })

    return NextResponse.json({
      cliente,
      totalGasto: totais._sum.valorTotal || 0,
      totalOrcamentos: totais._count
    })
  } catch (error) {
    console.error('[Clientes] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar cliente' }, { status: 500 })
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

    const existing = await prisma.cliente.findFirst({ where: { id: params.id, ...tw } })
    if (!existing) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 })
    }

    const cliente = await prisma.cliente.update({
      where: { id: params.id },
      data: {
        nome: body.nome?.trim() || existing.nome,
        telefone: body.telefone?.trim() ?? existing.telefone,
        email: body.email?.trim() ?? existing.email,
        cpfCnpj: body.cpfCnpj?.trim() ?? existing.cpfCnpj,
        endereco: body.endereco?.trim() ?? existing.endereco,
        observacoes: body.observacoes?.trim() ?? existing.observacoes,
      }
    })

    return NextResponse.json({ cliente })
  } catch (error) {
    console.error('[Clientes] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar cliente' }, { status: 500 })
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

    const existing = await prisma.cliente.findFirst({ where: { id: params.id, ...tw } })
    if (!existing) {
      return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 })
    }

    // Soft delete - apenas inativar
    await prisma.cliente.update({
      where: { id: params.id },
      data: { ativo: false }
    })

    return NextResponse.json({ message: 'Cliente inativado com sucesso' })
  } catch (error) {
    console.error('[Clientes] Erro ao inativar:', error)
    return NextResponse.json({ error: 'Erro ao inativar cliente' }, { status: 500 })
  }
}
