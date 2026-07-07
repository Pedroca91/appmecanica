export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere, tenantCreateData } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }
    const tw = tenantWhere(session)
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const all = searchParams.get('all') === 'true'

    const where: any = {
      ...tw,
      ativo: true,
      ...(search && {
        OR: [
          { nome: { contains: search, mode: 'insensitive' } },
          { telefone: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { cpfCnpj: { contains: search, mode: 'insensitive' } },
        ]
      })
    }

    if (all) {
      const clientes = await prisma.cliente.findMany({
        where,
        orderBy: { nome: 'asc' },
        include: { _count: { select: { orcamentos: true, veiculos: true } } }
      })
      return NextResponse.json({ clientes })
    }

    const [clientes, total] = await Promise.all([
      prisma.cliente.findMany({
        where,
        orderBy: { nome: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { _count: { select: { orcamentos: true, veiculos: true } } }
      }),
      prisma.cliente.count({ where })
    ])

    return NextResponse.json({ clientes, total, totalPages: Math.ceil(total / limit), page })
  } catch (error) {
    console.error('[Clientes] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar clientes' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }
    const td = tenantCreateData(session)
    const body = await request.json()

    if (!body.nome || !body.nome.trim()) {
      return NextResponse.json({ error: 'Nome é obrigatório' }, { status: 400 })
    }

    const cliente = await prisma.cliente.create({
      data: {
        ...td,
        nome: body.nome.trim(),
        telefone: body.telefone?.trim() || null,
        email: body.email?.trim() || null,
        cpfCnpj: body.cpfCnpj?.trim() || null,
        endereco: body.endereco?.trim() || null,
        observacoes: body.observacoes?.trim() || null,
      },
      include: { _count: { select: { orcamentos: true, veiculos: true } } }
    })

    return NextResponse.json({ cliente }, { status: 201 })
  } catch (error) {
    console.error('[Clientes] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar cliente' }, { status: 500 })
  }
}
