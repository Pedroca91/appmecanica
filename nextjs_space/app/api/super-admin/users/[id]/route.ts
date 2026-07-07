export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isSuperAdmin } from '@/lib/tenant'
import bcrypt from 'bcryptjs'

// PUT - Atualizar usuário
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
    const { name, email, role, password } = body

    // Check email uniqueness if changed
    if (email) {
      const existing = await prisma.user.findFirst({
        where: { email: email.trim(), NOT: { id: params.id } },
      })
      if (existing) {
        return NextResponse.json({ error: 'Este email já está em uso' }, { status: 400 })
      }
    }

    const data: any = {}
    if (name !== undefined) data.name = name.trim()
    if (email !== undefined) data.email = email.trim()
    if (role !== undefined) data.role = role
    if (password?.trim()) {
      data.password = await bcrypt.hash(password.trim(), 12)
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        userEmail: session.user.email || '',
        action: 'USER_UPDATED',
        entity: 'user',
        entityId: user.id,
        details: JSON.stringify({ changes: Object.keys(data).filter(k => k !== 'password') }),
      },
    })

    return NextResponse.json({ user })
  } catch (error) {
    console.error('[Super Admin Users] Erro ao atualizar:', error)
    return NextResponse.json({ error: 'Erro ao atualizar usuário' }, { status: 500 })
  }
}
