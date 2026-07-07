
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { downloadFile } from '@/lib/s3'

export const dynamic = "force-dynamic"

// GET - Obter URL assinada da logo
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const logoPath = searchParams.get('path')

    if (!logoPath) {
      return NextResponse.json({ error: 'Logo path não fornecido' }, { status: 400 })
    }

    const signedUrl = await downloadFile(logoPath)
    
    return NextResponse.json({ url: signedUrl })

  } catch (error) {
    console.error('Erro ao obter URL da logo:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
