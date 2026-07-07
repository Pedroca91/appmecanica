import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getOficinaId, isSuperAdmin } from '@/lib/tenant'

export const dynamic = "force-dynamic"

// GET - Buscar dados da oficina do usuário logado
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const oficinaId = getOficinaId(session)
    const userId = (session.user as any).id

    let oficina = null
    if (oficinaId) {
      oficina = await prisma.oficina.findUnique({ where: { id: oficinaId } })
    } else {
      // Fallback: buscar pela relação userId (backward compat)
      oficina = await prisma.oficina.findUnique({ where: { userId } })
    }
    
    return NextResponse.json({ oficina })
  } catch (error) {
    console.error('Erro ao buscar dados da oficina:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// POST - Criar/Atualizar dados da oficina
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const oficinaId = getOficinaId(session)
    const body = await request.json()
    const {
      nome, endereco, telefone, email, cnpj, logoPath,
      corPrimaria, corSecundaria, prazoValidadePadrao, observacoesPadrao,
      whatsapp
    } = body

    let oficina
    const data = {
      nome,
      endereco: endereco || null,
      telefone: telefone || null,
      whatsapp: whatsapp || null,
      email: email || null,
      cnpj: cnpj || null,
      logoPath: logoPath || null,
      corPrimaria: corPrimaria || null,
      corSecundaria: corSecundaria || null,
      prazoValidadePadrao: Number(prazoValidadePadrao || 15),
      observacoesPadrao: observacoesPadrao || null
    }

    if (oficinaId) {
      oficina = await prisma.oficina.update({ where: { id: oficinaId }, data })
    } else {
      // Buscar ou criar pelo userId
      const existente = await prisma.oficina.findUnique({ where: { userId } })
      if (existente) {
        oficina = await prisma.oficina.update({ where: { userId }, data })
      } else {
        oficina = await prisma.oficina.create({ data: { ...data, userId } })
      }
    }

    return NextResponse.json({ oficina })
  } catch (error) {
    console.error('Erro ao salvar dados da oficina:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
