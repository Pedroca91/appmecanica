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

    const ordensServico = await prisma.ordemServico.findMany({
      include: {
        cliente: { select: { nome: true } },
        veiculo: { select: { modelo: true, placa: true } },
        orcamento: { select: { numero: true } },
      },
      orderBy: { createdAt: 'desc' }
    })

    const headers = [
      'Número', 'Título', 'Cliente', 'Veículo', 'Placa', 'Status', 'Prioridade',
      'Data Entrada', 'Previsão Entrega', 'Data Entrega', 'Valor Previsto', 'Valor Final',
      'Técnico', 'Orçamento', 'Criado em'
    ]

    const rows = ordensServico.map(os => [
      os.numero,
      os.titulo,
      os.cliente?.nome || '',
      os.veiculo?.modelo || '',
      os.veiculo?.placa || '',
      os.status,
      os.prioridade,
      formatDateBR(os.dataEntrada),
      formatDateBR(os.dataPrevisaoEntrega),
      formatDateBR(os.dataEntrega),
      os.valorPrevisto ? formatCurrency(os.valorPrevisto) : '',
      os.valorFinal ? formatCurrency(os.valorFinal) : '',
      os.tecnicoResponsavel || '',
      os.orcamento ? `#${os.orcamento.numero}` : '',
      formatDateBR(os.createdAt),
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="ordens_servico_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar OS:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
