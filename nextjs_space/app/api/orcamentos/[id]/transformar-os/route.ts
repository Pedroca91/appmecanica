export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere, tenantCreateData } from '@/lib/tenant'
import crypto from 'crypto'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const td = tenantCreateData(session)
    const tw = tenantWhere(session)
    const orcamentoId = params.id

    // Buscar orçamento completo (filtro por tenant, não apenas userId)
    const orcamento = await prisma.orcamento.findFirst({
      where: { id: orcamentoId, ...tw },
      include: { servicos: true, pecas: true, ordensServico: { select: { id: true, numero: true } } }
    })

    if (!orcamento) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 })
    }

    // Verificar se já existe OS vinculada
    if (orcamento.ordensServico && orcamento.ordensServico.length > 0) {
      return NextResponse.json(
        { error: 'Este orçamento já possui uma Ordem de Serviço vinculada', osId: orcamento.ordensServico[0].id },
        { status: 409 }
      )
    }

    // Verificar se status é APROVADO
    if (orcamento.status !== 'APROVADO') {
      return NextResponse.json(
        { error: 'Somente orçamentos aprovados podem ser transformados em OS' },
        { status: 400 }
      )
    }

    // Verificar se tem cliente e veículo vinculados
    if (!orcamento.clienteId || !orcamento.veiculoId) {
      return NextResponse.json(
        { error: 'O orçamento precisa ter cliente e veículo cadastrados para gerar uma OS. Edite o orçamento e vincule um cliente e veículo.' },
        { status: 400 }
      )
    }

    // Gerar próximo número de OS (filtro por tenant)
    const lastOS = await prisma.ordemServico.findFirst({
      where: { ...tw },
      orderBy: { numero: 'desc' },
      select: { numero: true }
    })
    const nextNum = lastOS ? (parseInt(lastOS.numero) + 1).toString().padStart(6, '0') : '000001'
    const publicToken = crypto.randomBytes(16).toString('hex')

    // Montar descrição com serviços e peças
    const servicosDesc = orcamento.servicos.map(s => `- ${s.descricao} (${s.quantidade}x R$ ${Number(s.valorUnitario).toFixed(2).replace('.', ',')})`).join('\n')
    const pecasDesc = orcamento.pecas.map(p => `- ${p.descricao} (${p.quantidade}x R$ ${Number(p.valorUnitario).toFixed(2).replace('.', ',')})`).join('\n')
    
    let descricao = `Originado do Orçamento #${orcamento.numero}`
    if (servicosDesc) descricao += `\n\nServiços:\n${servicosDesc}`
    if (pecasDesc) descricao += `\n\nPeças:\n${pecasDesc}`

    // Criar a OS com os dados do orçamento (inclui oficinaId via tenantCreateData)
    const ordemServico = await prisma.ordemServico.create({
      data: {
        ...td,
        numero: nextNum,
        clienteId: orcamento.clienteId,
        veiculoId: orcamento.veiculoId,
        orcamentoId: orcamento.id,
        titulo: `Serviço - ${orcamento.veiculoModelo} (Orç. #${orcamento.numero})`,
        descricaoProblema: descricao,
        observacoes: orcamento.observacoes || null,
        status: 'ABERTA',
        prioridade: 'MEDIA',
        dataEntrada: new Date(),
        valorPrevisto: Number(orcamento.valorTotal),
        publicToken,
      },
      include: {
        cliente: { select: { id: true, nome: true } },
        veiculo: { select: { id: true, modelo: true, placa: true } },
      }
    })

    return NextResponse.json({ ordemServico }, { status: 201 })
  } catch (error) {
    console.error('[Transformar OS] Erro:', error)
    return NextResponse.json({ error: 'Erro ao criar ordem de serviço' }, { status: 500 })
  }
}
