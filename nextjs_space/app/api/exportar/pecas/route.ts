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

    console.log(`[Exportar] Peças exportadas por ${session.user.email} em ${new Date().toISOString()}`)

    const pecas = await prisma.itemPeca.findMany({
      include: {
        orcamento: {
          select: { id: true, numero: true, clienteNome: true }
        }
      },
      orderBy: { orcamento: { createdAt: 'desc' } }
    })

    const headers = [
      'ID do Orçamento', 'Número do Orçamento', 'Cliente',
      'Descrição da Peça', 'Quantidade', 'Valor Unitário', 'Subtotal'
    ]

    const rows = pecas.map(p => [
      p.orcamento.id,
      p.orcamento.numero,
      p.orcamento.clienteNome,
      p.descricao,
      p.quantidade.toString(),
      formatCurrency(p.valorUnitario),
      formatCurrency(p.subtotal)
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="pecas_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar peças:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
