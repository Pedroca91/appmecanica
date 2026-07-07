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

    console.log(`[Exportar] Clientes cadastro exportado por ${session.user.email} em ${new Date().toISOString()}`)

    const clientes = await prisma.cliente.findMany({
      include: {
        _count: {
          select: {
            veiculos: true,
            orcamentos: true,
          }
        }
      },
      orderBy: { nome: 'asc' }
    })

    const headers = [
      'Nome', 'Telefone', 'E-mail', 'CPF/CNPJ', 'Endereço',
      'Observações', 'Ativo', 'Veículos', 'Orçamentos',
      'Criado em', 'Atualizado em'
    ]

    const rows = clientes.map(c => [
      c.nome,
      c.telefone || '',
      c.email || '',
      c.cpfCnpj || '',
      c.endereco || '',
      c.observacoes || '',
      c.ativo ? 'Sim' : 'Não',
      c._count.veiculos.toString(),
      c._count.orcamentos.toString(),
      formatDateBR(c.createdAt),
      formatDateBR(c.updatedAt),
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="clientes_cadastro_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar clientes cadastro:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
