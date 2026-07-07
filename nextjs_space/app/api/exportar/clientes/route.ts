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

    console.log(`[Exportar] Clientes consolidados exportados por ${session.user.email} em ${new Date().toISOString()}`)

    // Buscar todos os orçamentos para consolidar clientes
    const orcamentos = await prisma.orcamento.findMany({
      select: {
        clienteNome: true,
        clienteTelefone: true,
        clienteEmail: true,
        valorTotal: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' }
    })

    // Consolidar clientes por nome (normalizado)
    const clientesMap = new Map<string, {
      nome: string
      telefone: string
      email: string
      quantidade: number
      valorTotal: number
      primeiroOrcamento: Date
      ultimoOrcamento: Date
    }>()

    for (const orc of orcamentos) {
      const chave = orc.clienteNome.trim().toLowerCase()
      const existing = clientesMap.get(chave)
      const valor = Number(orc.valorTotal) || 0

      if (existing) {
        existing.quantidade += 1
        existing.valorTotal += valor
        // Atualizar telefone/email se estiver vazio no registro anterior
        if (!existing.telefone && orc.clienteTelefone) existing.telefone = orc.clienteTelefone
        if (!existing.email && orc.clienteEmail) existing.email = orc.clienteEmail
        if (orc.createdAt > existing.ultimoOrcamento) existing.ultimoOrcamento = orc.createdAt
        if (orc.createdAt < existing.primeiroOrcamento) existing.primeiroOrcamento = orc.createdAt
      } else {
        clientesMap.set(chave, {
          nome: orc.clienteNome.trim(),
          telefone: orc.clienteTelefone || '',
          email: orc.clienteEmail || '',
          quantidade: 1,
          valorTotal: valor,
          primeiroOrcamento: orc.createdAt,
          ultimoOrcamento: orc.createdAt,
        })
      }
    }

    const headers = [
      'Nome', 'Telefone', 'E-mail',
      'Quantidade de Orçamentos', 'Valor Total em Orçamentos',
      'Primeiro Orçamento', 'Último Orçamento'
    ]

    const clientes = Array.from(clientesMap.values())
      .sort((a, b) => b.quantidade - a.quantidade) // Mais frequentes primeiro

    const rows = clientes.map(c => [
      c.nome,
      c.telefone,
      c.email,
      c.quantidade.toString(),
      formatCurrency(c.valorTotal),
      formatDateBR(c.primeiroOrcamento),
      formatDateBR(c.ultimoOrcamento)
    ])

    const csv = generateCSV(headers, rows)
    const now = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="clientes_consolidados_${now}.csv"`,
      },
    })
  } catch (error) {
    console.error('[Exportar] Erro ao exportar clientes:', error)
    return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
  }
}
