export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateCSV, formatCurrency } from '@/lib/csv-utils'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 401 })
    }

    console.log(`[Exportar] Serviços exportados por ${session.user.email} em ${new Date().toISOString()}`)

    const servicos = await prisma.itemServico.findMany({
      include: {
        orcamento: {
          select: { id: true, numero: true, clienteNome: true }
        }
      },
      orderBy: { orcamento: { createdAt: 'desc' } }
    })

    const headers = [
      'ID do Orçamento', 'Número do Orçamento', 'Cliente',
      'Descrição do Serviço', 'Quantidade', 'Valor Unitário', 'Subtotal'
    ]

    const rows = servicos.map(s => [
      s.orcamento.id,
      s.orcamento.numero,
      s.orcamento.clienteNome,
      s.descricao,
      s.quantidade.toString(),
      formatCurrency(s.valorUnitario),
      formatCurrency(s.subtotal)
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="servicos_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar serviços:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
