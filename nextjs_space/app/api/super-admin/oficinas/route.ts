export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isSuperAdmin } from '@/lib/tenant'
import bcrypt from 'bcryptjs'

// Listar todas as oficinas
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const oficinas = await prisma.oficina.findMany({
      orderBy: { createdAt: 'desc' },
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
      }
    })

    return NextResponse.json({ oficinas })
  } catch (error) {
    console.error('[Super Admin] Erro ao listar oficinas:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

// Criar nova oficina
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const body = await request.json()
    const {
      nome, slug, cnpj, telefone, whatsapp, email, endereco,
      corPrimaria, corSecundaria, corFundo, corTexto,
      plano, limiteUsuarios, limiteOrcamentos, limiteOS,
      modulosAtivos, textoLoginTitulo, textoLoginSubtitulo,
      adminNome, adminEmail, adminSenha,
      clonarConfiguracoes
    } = body

    if (!nome?.trim() || !slug?.trim()) {
      return NextResponse.json({ error: 'Nome e slug são obrigatórios' }, { status: 400 })
    }

    if (!adminEmail?.trim() || !adminSenha?.trim()) {
      return NextResponse.json({ error: 'Email e senha do administrador são obrigatórios' }, { status: 400 })
    }

    // Verificar slug único
    const slugLimpo = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
    const existing = await prisma.oficina.findFirst({ where: { slug: slugLimpo } })
    if (existing) {
      return NextResponse.json({ error: 'Este slug já está em uso' }, { status: 400 })
    }

    // Verificar email único
    const existingUser = await prisma.user.findUnique({ where: { email: adminEmail.trim() } })
    if (existingUser) {
      return NextResponse.json({ error: 'Este email já está em uso' }, { status: 400 })
    }

    // Criar oficina + usuário admin em transação
    const result = await prisma.$transaction(async (tx) => {
      // Criar oficina
      const oficina = await tx.oficina.create({
        data: {
          nome: nome.trim(),
          slug: slugLimpo,
          cnpj: cnpj?.trim() || null,
          telefone: telefone?.trim() || null,
          whatsapp: whatsapp?.trim() || null,
          email: email?.trim() || null,
          endereco: endereco?.trim() || null,
          corPrimaria: corPrimaria || '#dc2626',
          corSecundaria: corSecundaria || '#000000',
          corFundo: corFundo || '#1a0a0a',
          corTexto: corTexto || '#ffffff',
          plano: plano || 'basico',
          limiteUsuarios: limiteUsuarios || 5,
          limiteOrcamentos: limiteOrcamentos || 0,
          limiteOS: limiteOS || 0,
          modulosAtivos: modulosAtivos || null,
          textoLoginTitulo: textoLoginTitulo?.trim() || null,
          textoLoginSubtitulo: textoLoginSubtitulo?.trim() || null,
          ativo: true,
        }
      })

      // Criar usuário admin
      const hashedPassword = await bcrypt.hash(adminSenha.trim(), 12)
      const admin = await tx.user.create({
        data: {
          name: adminNome?.trim() || nome.trim(),
          email: adminEmail.trim(),
          password: hashedPassword,
          role: 'admin',
          oficinaId: oficina.id,
        }
      })

      // Vincular usuário como owner
      await tx.oficina.update({
        where: { id: oficina.id },
        data: { userId: admin.id }
      })

      return { oficina, admin }
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        userEmail: session.user.email || '',
        action: 'OFICINA_CREATED',
        entity: 'oficina',
        entityId: result.oficina.id,
        details: JSON.stringify({ nome: result.oficina.nome, slug: result.oficina.slug, adminEmail: result.admin.email }),
      },
    })

    return NextResponse.json({
      oficina: result.oficina,
      admin: { id: result.admin.id, name: result.admin.name, email: result.admin.email }
    }, { status: 201 })
  } catch (error) {
    console.error('[Super Admin] Erro ao criar oficina:', error)
    return NextResponse.json({ error: 'Erro ao criar oficina' }, { status: 500 })
  }
}
