export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere, tenantCreateData } from '@/lib/tenant'
import crypto from 'crypto'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const prioridade = searchParams.get('prioridade') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = { ...tw }

    if (search) {
      where.OR = [
        { numero: { contains: search, mode: 'insensitive' } },
        { titulo: { contains: search, mode: 'insensitive' } },
        { tecnicoResponsavel: { contains: search, mode: 'insensitive' } },
        { cliente: { nome: { contains: search, mode: 'insensitive' } } },
        { veiculo: { modelo: { contains: search, mode: 'insensitive' } } },
        { veiculo: { placa: { contains: search, mode: 'insensitive' } } },
      ]
    }

    if (status) where.status = status
    if (prioridade) where.prioridade = prioridade

    const [ordensServico, total, counts] = await Promise.all([
      prisma.ordemServico.findMany({
        where,
        include: {
          cliente: { select: { id: true, nome: true, telefone: true } },
          veiculo: { select: { id: true, modelo: true, placa: true } },
          orcamento: { select: { id: true, numero: true, valorTotal: true } },
          _count: { select: { vistorias: true, fotosVistoria: true, avarias: true, pecasDefeito: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.ordemServico.count({ where }),
      prisma.ordemServico.groupBy({
        by: ['status'],
        where: { ...tw },
        _count: true,
      })
    ])

    const statusCounts: Record<string, number> = {}
    counts.forEach((c: any) => { statusCounts[c.status] = c._count })

    return NextResponse.json({
      ordensServico,
      total,
      pages: Math.ceil(total / limit),
      statusCounts,
    })
  } catch (error) {
    console.error('[OS] Erro ao listar:', error)
    return NextResponse.json({ error: 'Erro ao listar ordens de serviço' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const td = tenantCreateData(session)
    const tw = tenantWhere(session)
    const body = await request.json()

    const { clienteId, veiculoId, orcamentoId, titulo, descricaoProblema, diagnostico,
      observacoes, prioridade, dataEntrada, dataPrevisaoEntrega, valorPrevisto,
      tecnicoResponsavel, acessoriosRecebidos } = body

    if (!clienteId || !veiculoId || !titulo) {
      return NextResponse.json({ error: 'Cliente, veículo e título são obrigatórios' }, { status: 400 })
    }

    // Verificar se orcamento já tem OS
    if (orcamentoId) {
      const existingOS = await prisma.ordemServico.findFirst({ where: { orcamentoId, ...tw } })
      if (existingOS) {
        return NextResponse.json({ error: 'Este orçamento já possui uma OS vinculada', existingOSId: existingOS.id }, { status: 409 })
      }
    }

    // Gerar próximo número
    const lastOS = await prisma.ordemServico.findFirst({
      where: { ...tw },
      orderBy: { numero: 'desc' },
      select: { numero: true }
    })
    const nextNum = lastOS ? (parseInt(lastOS.numero) + 1).toString().padStart(6, '0') : '000001'

    const publicToken = crypto.randomBytes(16).toString('hex')

    const ordemServico = await prisma.ordemServico.create({
      data: {
        ...td,
        numero: nextNum,
        clienteId,
        veiculoId,
        orcamentoId: orcamentoId || null,
        titulo,
        descricaoProblema: descricaoProblema || null,
        diagnostico: diagnostico || null,
        observacoes: observacoes || null,
        prioridade: prioridade || 'MEDIA',
        dataEntrada: dataEntrada ? new Date(dataEntrada) : new Date(),
        dataPrevisaoEntrega: dataPrevisaoEntrega ? new Date(dataPrevisaoEntrega) : null,
        valorPrevisto: valorPrevisto ? parseFloat(valorPrevisto) : null,
        tecnicoResponsavel: tecnicoResponsavel || null,
        acessoriosRecebidos: acessoriosRecebidos ? JSON.stringify(acessoriosRecebidos) : null,
        publicToken,
      },
      include: {
        cliente: { select: { id: true, nome: true } },
        veiculo: { select: { id: true, modelo: true, placa: true } },
      }
    })

    return NextResponse.json({ ordemServico }, { status: 201 })
  } catch (error) {
    console.error('[OS] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar ordem de serviço' }, { status: 500 })
  }
}
