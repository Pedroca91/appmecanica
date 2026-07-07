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

    const vistorias = await prisma.vistoria.findMany({
      include: {
        ordemServico: { select: { numero: true } },
        _count: { select: { fotos: true, avarias: true, pecasDefeito: true } },
      },
      orderBy: { createdAt: 'desc' }
    })

    const headers = [
      'OS', 'Tipo', 'Quilometragem', 'Combustível', 'Status',
      'Fotos', 'Avarias', 'Peças com Defeito', 'Observações', 'Criado em'
    ]

    const rows = vistorias.map(v => [
      `#${v.ordemServico?.numero || ''}`,
      v.tipo,
      v.quilometragemEntrada || '',
      v.nivelCombustivel || '',
      v.status,
      v._count.fotos.toString(),
      v._count.avarias.toString(),
      v._count.pecasDefeito.toString(),
      v.observacoesGerais || '',
      formatDateBR(v.createdAt),
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="vistorias_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar vistorias:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
