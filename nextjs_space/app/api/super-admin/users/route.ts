export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isSuperAdmin } from '@/lib/tenant'
import bcrypt from 'bcryptjs'

// GET - Listar usuários de uma oficina
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const oficinaId = searchParams.get('oficinaId')

    const where: any = { role: { not: 'super_admin' } }
    if (oficinaId) where.oficinaId = oficinaId

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, role: true, createdAt: true,
        oficinaId: true,
        oficina: { select: { nome: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('[Super Admin Users] Erro:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

// POST - Criar usuário para uma oficina
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || !isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
    }

    const body = await request.json()
    const { name, email, password, role, oficinaId } = body

    if (!email?.trim() || !password?.trim() || !oficinaId) {
      return NextResponse.json({ error: 'Email, senha e oficina são obrigatórios' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email: email.trim() } })
    if (existing) {
      return NextResponse.json({ error: 'Este email já está em uso' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(password.trim(), 12)
    const user = await prisma.user.create({
      data: {
        name: name?.trim() || email.trim(),
        email: email.trim(),
        password: hashedPassword,
        role: role || 'user',
        oficinaId,
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        userEmail: session.user.email || '',
        action: 'USER_CREATED',
        entity: 'user',
        entityId: user.id,
        details: JSON.stringify({ email: user.email, role: user.role, oficinaId }),
      },
    })

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    console.error('[Super Admin Users] Erro ao criar:', error)
    return NextResponse.json({ error: 'Erro ao criar usuário' }, { status: 500 })
  }
}
