export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const os = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!os) return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })

    const body = await request.json()
    const { vistoriaId, fotoId, nomePeca, codigoPeca, localizacao, descricaoDefeito, status } = body

    if (!nomePeca) {
      return NextResponse.json({ error: 'Nome da peça é obrigatório' }, { status: 400 })
    }

    const peca = await prisma.pecaDefeito.create({
      data: {
        ordemServicoId: params.id,
        vistoriaId: vistoriaId || null,
        fotoId: fotoId || null,
        nomePeca,
        codigoPeca: codigoPeca || null,
        localizacao: localizacao || null,
        descricaoDefeito: descricaoDefeito || null,
        status: status || 'Identificada',
      },
      include: { foto: true }
    })

    return NextResponse.json({ peca }, { status: 201 })
  } catch (error) {
    console.error('[PecaDefeito] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar peça com defeito' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const body = await request.json()
    const { pecaId, nomePeca, codigoPeca, localizacao, descricaoDefeito, status, fotoId, itemPecaOrcamentoId } = body
    if (!pecaId) return NextResponse.json({ error: 'pecaId obrigatório' }, { status: 400 })

    const updateData: any = {}
    if (nomePeca !== undefined) updateData.nomePeca = nomePeca
    if (codigoPeca !== undefined) updateData.codigoPeca = codigoPeca
    if (localizacao !== undefined) updateData.localizacao = localizacao
    if (descricaoDefeito !== undefined) updateData.descricaoDefeito = descricaoDefeito
    if (status !== undefined) updateData.status = status
    if (fotoId !== undefined) updateData.fotoId = fotoId || null
    if (itemPecaOrcamentoId !== undefined) updateData.itemPecaOrcamentoId = itemPecaOrcamentoId

    const peca = await prisma.pecaDefeito.update({
      where: { id: pecaId },
      data: updateData,
      include: { foto: true }
    })

    return NextResponse.json({ peca })
  } catch (error) {
    console.error('[PecaDefeito] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar peça com defeito' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const pecaId = searchParams.get('pecaId')
    if (!pecaId) return NextResponse.json({ error: 'pecaId obrigatório' }, { status: 400 })

    await prisma.pecaDefeito.delete({ where: { id: pecaId } })
    return NextResponse.json({ message: 'Peça com defeito excluída' })
  } catch (error) {
    console.error('[PecaDefeito] Erro ao excluir:', error)
    return NextResponse.json({ error: 'Erro ao excluir peça com defeito' }, { status: 500 })
  }
}
