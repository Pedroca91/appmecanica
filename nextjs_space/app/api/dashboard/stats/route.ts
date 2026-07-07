import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere, isSuperAdmin } from '@/lib/tenant'

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)

    const [
      totalOrcamentos,
      orcamentosPendentes,
      orcamentosAprovados,
      orcamentosRejeitados,
      valorTotalResult,
      totalClientes,
      totalVeiculos,
      totalOS,
      osAbertas,
      osEmExecucao,
      osProntas,
      osEntregues
    ] = await Promise.all([
      prisma.orcamento.count({ where: { ...tw } }),
      prisma.orcamento.count({ where: { ...tw, status: 'PENDENTE' } }),
      prisma.orcamento.count({ where: { ...tw, status: 'APROVADO' } }),
      prisma.orcamento.count({ where: { ...tw, status: 'REJEITADO' } }),
      prisma.orcamento.aggregate({ where: { ...tw }, _sum: { valorTotal: true } }),
      prisma.cliente.count({ where: { ...tw, ativo: true } }),
      prisma.veiculo.count({ where: { ...tw, ativo: true } }),
      prisma.ordemServico.count({ where: { ...tw } }),
      prisma.ordemServico.count({ where: { ...tw, status: { in: ['ABERTA', 'EM_DIAGNOSTICO'] } } }),
      prisma.ordemServico.count({ where: { ...tw, status: 'EM_EXECUCAO' } }),
      prisma.ordemServico.count({ where: { ...tw, status: 'PRONTA' } }),
      prisma.ordemServico.count({ where: { ...tw, status: 'ENTREGUE' } }),
    ])

    const ultimasOS = await prisma.ordemServico.findMany({
      where: { ...tw, status: { notIn: ['ENTREGUE', 'CANCELADA'] } },
      include: {
        cliente: { select: { nome: true } },
        veiculo: { select: { modelo: true, placa: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    })

    return NextResponse.json({
      totalOrcamentos, orcamentosPendentes, orcamentosAprovados, orcamentosRejeitados,
      valorTotal: Number(valorTotalResult._sum.valorTotal || 0),
      totalClientes, totalVeiculos, totalOS, osAbertas, osEmExecucao, osProntas, osEntregues,
      ultimasOS,
    })
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
