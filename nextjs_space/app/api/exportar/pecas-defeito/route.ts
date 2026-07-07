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

    const pecas = await prisma.pecaDefeito.findMany({
      include: {
        ordemServico: { select: { numero: true } },
      },
      orderBy: { createdAt: 'desc' }
    })

    const headers = ['OS', 'Nome da Peça', 'Código', 'Localização', 'Descrição do Defeito', 'Status', 'Criado em']

    const rows = pecas.map(p => [
      `#${p.ordemServico?.numero || ''}`,
      p.nomePeca,
      p.codigoPeca || '',
      p.localizacao || '',
      p.descricaoDefeito || '',
      p.status,
      formatDateBR(p.createdAt),
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="pecas_defeito_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar peças com defeito:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
