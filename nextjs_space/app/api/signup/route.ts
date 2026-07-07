import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import bcrypt from "bcryptjs"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    const body = await req.json()
    const { email, password, name } = body

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: "Todos os campos são obrigatórios" },
        { status: 400 }
      )
    }

    // Apenas usuários autenticados (admin/super_admin) podem criar novos usuários
    // OU o primeiro usuário do sistema pode ser criado sem autenticação
    const userCount = await prisma.user.count()
    const isAuthenticated = !!session?.user
    const isAdmin = session?.user?.role === 'admin' || session?.user?.role === 'super_admin'

    if (userCount > 0 && !isAdmin) {
      return NextResponse.json(
        { error: "Apenas administradores podem criar novos usuários. Solicite ao administrador da sua oficina." },
        { status: 403 }
      )
    }

    // Verifica se o usuário já existe
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "Email já cadastrado" },
        { status: 400 }
      )
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(password, 10)

    // Se é admin criando, vincular à mesma oficina
    const oficinaId = (session?.user as any)?.oficinaId || null

    // Cria o usuário
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: "user",
        oficinaId: oficinaId,
      }
    })

    // Se é o primeiro usuário (setup inicial), criar oficina
    if (userCount === 0) {
      await prisma.oficina.create({
        data: {
          userId: user.id,
          nome: name,
          prazoValidadePadrao: 15,
        }
      })
    }

    return NextResponse.json(
      { message: "Usuário criado com sucesso", userId: user.id },
      { status: 201 }
    )
  } catch (error: any) {
    console.error("Erro ao criar usuário:", error)
    return NextResponse.json(
      { error: "Erro ao criar usuário" },
      { status: 500 }
    )
  }
}
