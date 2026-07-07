export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isSuperAdmin } from '@/lib/tenant'

// Obter detalhes de uma oficina
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const oficina = await prisma.oficina.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            clientes: true,
            veiculos: true,
            orcamentos: true,
            ordensServico: true,
            usuarios: true,
          }
        },
        user: { select: { id: true, name: true, email: true } },
        usuarios: { select: { id: true, name: true, email: true, role: true } },
      }
    })

    if (!oficina) {
      return NextResponse.json({ error: 'Oficina não encontrada' }, { status: 404 })
    }

    return NextResponse.json({ oficina })
  } catch (error) {
    console.error('[Super Admin] Erro:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

// Atualizar oficina
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const body = await request.json()
    const {
      nome, slug, cnpj, telefone, whatsapp, email, endereco,
      corPrimaria, corSecundaria, corFundo, corTexto,
      ativo, plano, limiteUsuarios, limiteOrcamentos, limiteOS,
      modulosAtivos, textoLoginTitulo, textoLoginSubtitulo,
      prazoValidadePadrao, observacoesPadrao
    } = body

    // Verificar slug único se alterado
    if (slug) {
      const slugLimpo = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
      const existing = await prisma.oficina.findFirst({
        where: { slug: slugLimpo, NOT: { id: params.id } }
      })
      if (existing) {
        return NextResponse.json({ error: 'Este slug já está em uso' }, { status: 400 })
      }
    }

    const oficina = await prisma.oficina.update({
      where: { id: params.id },
      data: {
        ...(nome !== undefined && { nome: nome.trim() }),
        ...(slug !== undefined && { slug: slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') }),
        ...(cnpj !== undefined && { cnpj: cnpj?.trim() || null }),
        ...(telefone !== undefined && { telefone: telefone?.trim() || null }),
        ...(whatsapp !== undefined && { whatsapp: whatsapp?.trim() || null }),
        ...(email !== undefined && { email: email?.trim() || null }),
        ...(endereco !== undefined && { endereco: endereco?.trim() || null }),
        ...(corPrimaria !== undefined && { corPrimaria }),
        ...(corSecundaria !== undefined && { corSecundaria }),
        ...(corFundo !== undefined && { corFundo }),
        ...(corTexto !== undefined && { corTexto }),
        ...(ativo !== undefined && { ativo }),
        ...(plano !== undefined && { plano }),
        ...(limiteUsuarios !== undefined && { limiteUsuarios }),
        ...(limiteOrcamentos !== undefined && { limiteOrcamentos }),
        ...(limiteOS !== undefined && { limiteOS }),
        ...(modulosAtivos !== undefined && { modulosAtivos }),
        ...(textoLoginTitulo !== undefined && { textoLoginTitulo: textoLoginTitulo?.trim() || null }),
        ...(textoLoginSubtitulo !== undefined && { textoLoginSubtitulo: textoLoginSubtitulo?.trim() || null }),
        ...(prazoValidadePadrao !== undefined && { prazoValidadePadrao }),
        ...(observacoesPadrao !== undefined && { observacoesPadrao: observacoesPadrao?.trim() || null }),
      }
    })

    // Audit log
    const changedFields = Object.keys(body).filter(k => body[k] !== undefined)
    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        userEmail: session.user.email || '',
        action: ativo !== undefined ? (ativo ? 'OFICINA_ACTIVATED' : 'OFICINA_DEACTIVATED') : 'OFICINA_UPDATED',
        entity: 'oficina',
        entityId: params.id,
        details: JSON.stringify({ changes: changedFields, nome: oficina.nome }),
      },
    })

    return NextResponse.json({ oficina })
  } catch (error) {
    console.error('[Super Admin] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar oficina' }, { status: 500 })
  }
}
