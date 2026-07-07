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
    const clienteId = searchParams.get('clienteId') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = {
      ...tw,
      ativo: true,
      ...(clienteId && { clienteId }),
      ...(search && {
        OR: [
          { placa: { contains: search, mode: 'insensitive' } },
          { modelo: { contains: search, mode: 'insensitive' } },
          { marca: { contains: search, mode: 'insensitive' } },
          { cliente: { nome: { contains: search, mode: 'insensitive' } } },
        ]
      })
    }

    const [veiculos, total] = await Promise.all([
      prisma.veiculo.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          cliente: { select: { id: true, nome: true, telefone: true } },
          _count: { select: { orcamentos: true } }
        }
      }),
      prisma.veiculo.count({ where })
    ])

    return NextResponse.json({ veiculos, total, totalPages: Math.ceil(total / limit), page })
  } catch (error) {
    console.error('[Veículos] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar veículos' }, { status: 500 })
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

    if (!body.clienteId || !body.modelo?.trim()) {
      return NextResponse.json({ error: 'Cliente e modelo são obrigatórios' }, { status: 400 })
    }

    const veiculo = await prisma.veiculo.create({
      data: {
        ...td,
        clienteId: body.clienteId,
        placa: body.placa?.trim().toUpperCase() || null,
        marca: body.marca?.trim() || null,
        modelo: body.modelo.trim(),
        ano: body.ano?.trim() || null,
        cor: body.cor?.trim() || null,
        quilometragem: body.quilometragem?.trim() || null,
        observacoes: body.observacoes?.trim() || null,
      },
      include: {
        cliente: { select: { id: true, nome: true } },
        _count: { select: { orcamentos: true } }
      }
    })

    return NextResponse.json({ veiculo }, { status: 201 })
  } catch (error) {
    console.error('[Veículos] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar veículo' }, { status: 500 })
  }
}
