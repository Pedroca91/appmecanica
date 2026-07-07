export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'

export async function PUT(request: NextRequest, { params }: { params: { id: string, fotoId: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const body = await request.json()
    const { categoria, descricao, visivelCliente } = body

    const updateData: any = {}
    if (categoria !== undefined) updateData.categoria = categoria
    if (descricao !== undefined) updateData.descricao = descricao
    if (visivelCliente !== undefined) updateData.visivelCliente = visivelCliente

    const foto = await prisma.fotoVistoria.update({
      where: { id: params.fotoId },
      data: updateData,
    })

    return NextResponse.json({ foto })
  } catch (error) {
    console.error('[Foto] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar foto' }, { status: 500 })
  }
}
