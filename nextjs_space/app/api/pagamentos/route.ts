export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const searchParams = request.nextUrl.searchParams
    const orcamentoId = searchParams.get('orcamentoId')

    if (orcamentoId) {
      const pagamentos = await prisma.pagamento.findMany({
        where: { orcamentoId, orcamento: { ...tw } },
        orderBy: { dataRecebimento: 'desc' }
      })
      return NextResponse.json({ pagamentos })
    } else {
      const orcamentos = await prisma.orcamento.findMany({
        where: { ...tw, status: 'APROVADO' },
        include: { pagamentos: { orderBy: { dataRecebimento: 'desc' } } },
        orderBy: { updatedAt: 'desc' }
      })
      return NextResponse.json({ orcamentos })
    }
  } catch (error) {
    console.error('Erro ao buscar pagamentos:', error)
    return NextResponse.json({ error: 'Erro ao buscar pagamentos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const body = await request.json()
    const { orcamentoId, valorRecebido, dataRecebimento, metodoPagamento, observacoes } = body

    const orcamento = await prisma.orcamento.findFirst({
      where: { id: orcamentoId, ...tw, status: 'APROVADO' }
    })

    if (!orcamento) {
      return NextResponse.json({ error: 'Orçamento não encontrado ou não aprovado' }, { status: 404 })
    }

    const pagamento = await prisma.pagamento.create({
      data: {
        orcamentoId,
        valorRecebido: parseFloat(valorRecebido),
        dataRecebimento: new Date(dataRecebimento),
        metodoPagamento,
        observacoes
      }
    })

    return NextResponse.json({ pagamento }, { status: 201 })
  } catch (error) {
    console.error('Erro ao criar pagamento:', error)
    return NextResponse.json({ error: 'Erro ao criar pagamento' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const pagamentoId = request.nextUrl.searchParams.get('id')
    if (!pagamentoId) {
      return NextResponse.json({ error: 'ID do pagamento não fornecido' }, { status: 400 })
    }

    const pagamento = await prisma.pagamento.findFirst({
      where: { id: pagamentoId, orcamento: { ...tw } }
    })

    if (!pagamento) {
      return NextResponse.json({ error: 'Pagamento não encontrado' }, { status: 404 })
    }

    await prisma.pagamento.delete({ where: { id: pagamentoId } })
    return NextResponse.json({ message: 'Pagamento excluído com sucesso' })
  } catch (error) {
    console.error('Erro ao excluir pagamento:', error)
    return NextResponse.json({ error: 'Erro ao excluir pagamento' }, { status: 500 })
  }
}
