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
    const { vistoriaId, fotoId, tipo, local, gravidade, descricao } = body

    if (!vistoriaId || !tipo || !local) {
      return NextResponse.json({ error: 'Vistoria, tipo e local são obrigatórios' }, { status: 400 })
    }

    const avaria = await prisma.avaria.create({
      data: {
        vistoriaId,
        ordemServicoId: params.id,
        fotoId: fotoId || null,
        tipo,
        local,
        gravidade: gravidade || 'Leve',
        descricao: descricao || null,
      },
      include: { foto: true }
    })

    return NextResponse.json({ avaria }, { status: 201 })
  } catch (error) {
    console.error('[Avaria] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar avaria' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const body = await request.json()
    const { avariaId, tipo, local, gravidade, descricao, fotoId } = body
    if (!avariaId) return NextResponse.json({ error: 'avariaId obrigatório' }, { status: 400 })

    const updateData: any = {}
    if (tipo !== undefined) updateData.tipo = tipo
    if (local !== undefined) updateData.local = local
    if (gravidade !== undefined) updateData.gravidade = gravidade
    if (descricao !== undefined) updateData.descricao = descricao
    if (fotoId !== undefined) updateData.fotoId = fotoId || null

    const avaria = await prisma.avaria.update({
      where: { id: avariaId },
      data: updateData,
      include: { foto: true }
    })

    return NextResponse.json({ avaria })
  } catch (error) {
    console.error('[Avaria] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar avaria' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const avariaId = searchParams.get('avariaId')
    if (!avariaId) return NextResponse.json({ error: 'avariaId obrigatório' }, { status: 400 })

    await prisma.avaria.delete({ where: { id: avariaId } })
    return NextResponse.json({ message: 'Avaria excluída' })
  } catch (error) {
    console.error('[Avaria] Erro ao excluir:', error)
    return NextResponse.json({ error: 'Erro ao excluir avaria' }, { status: 500 })
  }
}
