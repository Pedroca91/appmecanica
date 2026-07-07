
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'

export const dynamic = "force-dynamic"

// GET - Buscar orçamento específico
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const { id } = await params

    const orcamento = await prisma.orcamento.findFirst({
      where: { 
        id,
        ...tw 
      },
      include: {
        servicos: true,
        pecas: true
      }
    })

    if (!orcamento) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 })
    }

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

    return NextResponse.json({ orcamento: orcamentoFormatado })

  } catch (error) {
    console.error('Erro ao buscar orçamento:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// PUT - Atualizar orçamento
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const { id } = await params
    
    // Verificar se o orçamento pertence ao usuário
    const orcamentoExistente = await prisma.orcamento.findFirst({
      where: { id, ...tw }
    })

    if (!orcamentoExistente) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 })
    }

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
      pecas,
      status
    } = body

    // Calcular totais
    const subtotalServicos = servicos?.reduce((total: number, item: any) => 
      total + (Number(item.valorUnitario) * item.quantidade), 0) || 0
    
    const subtotalPecas = pecas?.reduce((total: number, item: any) => 
      total + (Number(item.valorUnitario) * item.quantidade), 0) || 0
    
    const valorTotal = subtotalServicos + subtotalPecas + Number(valorMaoObra || 0)

    // Atualizar orçamento
    const orcamento = await prisma.orcamento.update({
      where: { id },
      data: {
        clienteNome,
        clienteTelefone: clienteTelefone || null,
        clienteEmail: clienteEmail || null,
        veiculoModelo,
        veiculoPlaca: veiculoPlaca || null,
        valorMaoObra: Number(valorMaoObra || 0),
        prazoValidade: Number(prazoValidade),
        observacoes: observacoes || null,
        subtotalServicos,
        subtotalPecas,
        valorTotal,
        status: status || undefined,
        // Atualizar servicos
        servicos: {
          deleteMany: {},
          create: servicos?.map((item: any) => ({
            descricao: item.descricao,
            quantidade: Number(item.quantidade),
            valorUnitario: Number(item.valorUnitario),
            subtotal: Number(item.valorUnitario) * Number(item.quantidade)
          })) || []
        },
        // Atualizar peças
        pecas: {
          deleteMany: {},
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

    return NextResponse.json({ orcamento: orcamentoFormatado })

  } catch (error) {
    console.error('Erro ao atualizar orçamento:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// DELETE - Excluir orçamento
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const tw = tenantWhere(session)
    const { id } = await params

    // Verificar se o orçamento pertence ao usuário
    const orcamentoExistente = await prisma.orcamento.findFirst({
      where: { id, ...tw }
    })

    if (!orcamentoExistente) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 })
    }

    await prisma.orcamento.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Orçamento excluído com sucesso' })

  } catch (error) {
    console.error('Erro ao excluir orçamento:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
