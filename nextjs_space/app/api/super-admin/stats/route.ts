export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isSuperAdmin } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const [totalOficinas, oficinasAtivas, oficinasInativas, totalUsuarios, totalClientes, totalVeiculos, totalOrcamentos, totalOS, pagamentos] = await Promise.all([
      prisma.oficina.count(),
      prisma.oficina.count({ where: { ativo: true } }),
      prisma.oficina.count({ where: { ativo: false } }),
      prisma.user.count({ where: { role: { not: 'super_admin' } } }),
      prisma.cliente.count(),
      prisma.veiculo.count(),
      prisma.orcamento.count(),
      prisma.ordemServico.count(),
      prisma.pagamento.aggregate({ _sum: { valorRecebido: true } }),
    ])

    // Total a receber: orçamentos aprovados sem pagamento completo
    const orcamentosAprovados = await prisma.orcamento.findMany({
      where: { status: 'APROVADO' },
      select: { id: true, valorTotal: true },
    })
    const pagamentosPorOrcamento = await prisma.pagamento.groupBy({
      by: ['orcamentoId'],
      _sum: { valorRecebido: true },
    })
    const pagMap = new Map(pagamentosPorOrcamento.map(p => [p.orcamentoId, Number(p._sum.valorRecebido || 0)]))
    let totalAReceber = 0
    for (const orc of orcamentosAprovados) {
      const pago = pagMap.get(orc.id) || 0
      const restante = Number(orc.valorTotal) - pago
      if (restante > 0) totalAReceber += restante
    }

    return NextResponse.json({
      totalOficinas,
      oficinasAtivas,
      oficinasInativas,
      totalUsuarios,
      totalClientes,
      totalVeiculos,
      totalOrcamentos,
      totalOS,
      totalRecebido: Number(pagamentos._sum.valorRecebido || 0),
      totalAReceber,
    })
  } catch (error) {
    console.error('[Super Admin Stats] Erro:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
