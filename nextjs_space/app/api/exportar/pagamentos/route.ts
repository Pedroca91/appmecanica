export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateCSV, formatDateBR, formatCurrency } from '@/lib/csv-utils'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 401 })
    }

    console.log(`[Exportar] Pagamentos exportados por ${session.user.email} em ${new Date().toISOString()}`)

    const pagamentos = await prisma.pagamento.findMany({
      include: {
        orcamento: {
          select: { id: true, numero: true, clienteNome: true }
        }
      },
      orderBy: { dataRecebimento: 'desc' }
    })

    const headers = [
      'ID do Pagamento', 'ID do Orçamento', 'Número do Orçamento', 'Cliente',
      'Valor', 'Data', 'Método de Pagamento', 'Observações'
    ]

    const rows = pagamentos.map(p => [
      p.id,
      p.orcamento.id,
      p.orcamento.numero,
      p.orcamento.clienteNome,
      formatCurrency(p.valorRecebido),
      formatDateBR(p.dataRecebimento),
      p.metodoPagamento,
      p.observacoes || ''
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="pagamentos_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar pagamentos:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
