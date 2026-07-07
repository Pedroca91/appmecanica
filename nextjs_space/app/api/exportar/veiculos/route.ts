export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateCSV, formatDateBR } from '@/lib/csv-utils'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 401 })
    }

    console.log(`[Exportar] Veículos exportados por ${session.user.email} em ${new Date().toISOString()}`)

    const veiculos = await prisma.veiculo.findMany({
      include: {
        cliente: {
          select: { nome: true }
        },
        _count: {
          select: { orcamentos: true }
        }
      },
      orderBy: { modelo: 'asc' }
    })

    const headers = [
      'Modelo', 'Placa', 'Marca', 'Ano', 'Cor', 'Quilometragem',
      'Proprietário', 'Observações', 'Ativo', 'Orçamentos',
      'Criado em', 'Atualizado em'
    ]

    const rows = veiculos.map(v => [
      v.modelo,
      v.placa || '',
      v.marca || '',
      v.ano || '',
      v.cor || '',
      v.quilometragem || '',
      v.cliente?.nome || '',
      v.observacoes || '',
      v.ativo ? 'Sim' : 'Não',
      v._count.orcamentos.toString(),
      formatDateBR(v.createdAt),
      formatDateBR(v.updatedAt),
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="veiculos_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar veículos:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
