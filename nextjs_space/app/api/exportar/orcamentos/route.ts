export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateCSV, formatDateBR, formatCurrency, formatStatus } from '@/lib/csv-utils'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 401 })
    }

    console.log(`[Exportar] Orçamentos exportados por ${session.user.email} em ${new Date().toISOString()}`)

    const orcamentos = await prisma.orcamento.findMany({
      orderBy: { createdAt: 'desc' },
    })

    const headers = [
      'ID', 'Número', 'Cliente', 'Telefone', 'E-mail',
      'Veículo', 'Placa', 'Status', 'Valor Total',
      'Data de Criação', 'Data de Atualização', 'Observações'
    ]

    const rows = orcamentos.map(o => [
      o.id,
      o.numero,
      o.clienteNome,
      o.clienteTelefone || '',
      o.clienteEmail || '',
      o.veiculoModelo,
      o.veiculoPlaca || '',
      formatStatus(o.status),
      formatCurrency(o.valorTotal),
      formatDateBR(o.createdAt),
      formatDateBR(o.updatedAt),
      o.observacoes || ''
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="orcamentos_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar orçamentos:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
