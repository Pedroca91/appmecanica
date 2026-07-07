export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { downloadFile } from '@/lib/s3'

// API pública para obter dados de identidade visual da oficina (sem auth)
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const oficina = await prisma.oficina.findFirst({
      where: { slug: params.slug, ativo: true },
      select: {
        id: true,
        nome: true,
        slug: true,
        logoPath: true,
        bannerPath: true,
        corPrimaria: true,
        corSecundaria: true,
        corFundo: true,
        corTexto: true,
        textoLoginTitulo: true,
        textoLoginSubtitulo: true,
      }
    })

    if (!oficina) {
      return NextResponse.json({ error: 'Oficina não encontrada' }, { status: 404 })
    }

    // Gerar URL do logo se existir
    let logoUrl = null
    if (oficina.logoPath) {
      try {
        logoUrl = await downloadFile(oficina.logoPath)
      } catch (e) {
        console.error('Erro ao gerar URL do logo:', e)
      }
    }

    return NextResponse.json({
      oficina: {
        ...oficina,
        logoUrl,
      }
    })
  } catch (error) {
    console.error('[Oficina Pública] Erro:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
