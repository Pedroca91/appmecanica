
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere, tenantCreateData } from '@/lib/tenant'
import { randomUUID } from 'crypto'

export const dynamic = 'force-dynamic'

// GET - Listar orçamentos com filtros e busca
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const userId = (session.user as any).id
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = parseInt(searchParams.get('limit') ?? '10')
    
    const skip = (page - 1) * limit

    const where: any = { ...tw }
    
    // Filtro por busca (número, cliente, placa)
    if (search) {
      where.OR = [
        { numero: { contains: search, mode: 'insensitive' } },
        { clienteNome: { contains: search, mode: 'insensitive' } },
        { veiculoPlaca: { contains: search, mode: 'insensitive' } }
      ]
    }
    
    // Filtro por status
    if (status && status !== 'TODOS') {
      where.status = status
    }

    const [orcamentos, total] = await Promise.all([
      prisma.orcamento.findMany({
        where,
        include: {
          servicos: true,
          pecas: true,
          ordensServico: { select: { id: true, numero: true, status: true }, take: 1 }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.orcamento.count({ where })
    ])

    // Converte Decimal para number para serialização JSON
    const orcamentosFormatados = orcamentos.map(orcamento => ({
      ...orcamento,
      valorMaoObra: Number(orcamento.valorMaoObra),
      subtotalServicos: Number(orcamento.subtotalServicos),
      subtotalPecas: Number(orcamento.subtotalPecas),
      valorTotal: Number(orcamento.valorTotal),
      osVinculada: orcamento.ordensServico?.[0] || null,
      servicos: orcamento.servicos?.map(servico => ({
        ...servico,
        valorUnitario: Number(servico.valorUnitario),
        subtotal: Number(servico.subtotal)
      })) || [],
      pecas: orcamento.pecas?.map(peca => ({
        ...peca,
        valorUnitario: Number(peca.valorUnitario),
        subtotal: Number(peca.subtotal)
      })) || []
    }))

    return NextResponse.json({
      orcamentos: orcamentosFormatados,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    })

  } catch (error) {
    console.error('Erro ao buscar orçamentos:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// POST - Criar novo orçamento
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const td = tenantCreateData(session)
    const userId = td.userId
    const body = await request.json()
    const {
      clienteNome,
      clienteTelefone,
      clienteEmail,
      veiculoModelo,
      veiculoPlaca,
      valorMaoObra,
      prazoValidade,
      observacoes,
      servicos,
      pecas
    } = body

    // Gerar número sequencial do orçamento
    const ultimoOrcamento = await prisma.orcamento.findFirst({
      where: { ...tenantWhere(session) },
      orderBy: { numero: 'desc' }
    })
    
    const proximoNumero = ultimoOrcamento 
      ? String(parseInt(ultimoOrcamento.numero) + 1).padStart(6, '0')
      : '000001'

    // Calcular totais
    const subtotalServicos = servicos?.reduce((total: number, item: any) => 
      total + (Number(item.valorUnitario) * item.quantidade), 0) || 0
    
    const subtotalPecas = pecas?.reduce((total: number, item: any) => 
      total + (Number(item.valorUnitario) * item.quantidade), 0) || 0
    
    const valorTotal = subtotalServicos + subtotalPecas + Number(valorMaoObra || 0)

    // Tentar vincular ou criar cliente/veículo
    let clienteId = body.clienteId || null
    let veiculoId = body.veiculoId || null

    // Se não tem clienteId mas tem nome, tentar encontrar ou criar
    if (!clienteId && clienteNome) {
      const clienteExistente = await prisma.cliente.findFirst({
        where: { ...tenantWhere(session), nome: { equals: clienteNome.trim(), mode: 'insensitive' } }
      })
      if (clienteExistente) {
        clienteId = clienteExistente.id
      } else {
        const novoCliente = await prisma.cliente.create({
          data: { ...td, nome: clienteNome.trim(), telefone: clienteTelefone || null, email: clienteEmail || null }
        })
        clienteId = novoCliente.id
      }
    }

    // Se não tem veiculoId mas tem modelo, tentar encontrar ou criar
    if (!veiculoId && veiculoModelo && clienteId) {
      const veiculoExistente = await prisma.veiculo.findFirst({
        where: {
          clienteId,
          modelo: { equals: veiculoModelo.trim(), mode: 'insensitive' },
          ...(veiculoPlaca ? { placa: veiculoPlaca.trim().toUpperCase() } : {})
        }
      })
      if (veiculoExistente) {
        veiculoId = veiculoExistente.id
      } else {
        const novoVeiculo = await prisma.veiculo.create({
          data: { ...td, clienteId, modelo: veiculoModelo.trim(), placa: veiculoPlaca?.trim().toUpperCase() || null }
        })
        veiculoId = novoVeiculo.id
      }
    }

    // Criar orçamento com itens
    const orcamento = await prisma.orcamento.create({
      data: {
        ...td,
        numero: proximoNumero,
        publicToken: randomUUID(),
        clienteNome,
        clienteTelefone: clienteTelefone || null,
        clienteEmail: clienteEmail || null,
        veiculoModelo,
        veiculoPlaca: veiculoPlaca || null,
        clienteId,
        veiculoId,
        valorMaoObra: Number(valorMaoObra || 0),
        prazoValidade: Number(prazoValidade),
        observacoes: observacoes || null,
        subtotalServicos,
        subtotalPecas,
        valorTotal,
        servicos: {
          create: servicos?.map((item: any) => ({
            descricao: item.descricao,
            quantidade: Number(item.quantidade),
            valorUnitario: Number(item.valorUnitario),
            subtotal: Number(item.valorUnitario) * Number(item.quantidade)
          })) || []
        },
        pecas: {
          create: pecas?.map((item: any) => ({
            descricao: item.descricao,
            quantidade: Number(item.quantidade),
            valorUnitario: Number(item.valorUnitario),
            subtotal: Number(item.valorUnitario) * Number(item.quantidade)
          })) || []
        }
      },
      include: {
        servicos: true,
        pecas: true
      }
    })

    // Converter Decimal para number
    const orcamentoFormatado = {
      ...orcamento,
      valorMaoObra: Number(orcamento.valorMaoObra),
      subtotalServicos: Number(orcamento.subtotalServicos),
      subtotalPecas: Number(orcamento.subtotalPecas),
      valorTotal: Number(orcamento.valorTotal),
      servicos: orcamento.servicos?.map(servico => ({
        ...servico,
        valorUnitario: Number(servico.valorUnitario),
        subtotal: Number(servico.subtotal)
      })) || [],
      pecas: orcamento.pecas?.map(peca => ({
        ...peca,
        valorUnitario: Number(peca.valorUnitario),
        subtotal: Number(peca.subtotal)
      })) || []
    }

    return NextResponse.json({ orcamento: orcamentoFormatado }, { status: 201 })

  } catch (error) {
    console.error('Erro ao criar orçamento:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
