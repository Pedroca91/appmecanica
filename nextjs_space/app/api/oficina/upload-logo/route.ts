
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { uploadFile } from '@/lib/s3'
import sharp from 'sharp'

export const dynamic = "force-dynamic"

// Função para extrair cores dominantes de uma imagem
async function extractDominantColors(buffer: Buffer): Promise<{ primary: string; secondary: string }> {
  try {
    // Redimensionar a imagem para processar mais rápido
    const image = sharp(buffer).resize(100, 100, { fit: 'inside' })
    
    // Obter estatísticas de cor
    const { dominant } = await image.stats()
    
    // Converter RGB para HEX
    const rgbToHex = (r: number, g: number, b: number) => {
      return '#' + [r, g, b].map(x => {
        const hex = Math.round(x).toString(16)
        return hex.length === 1 ? '0' + hex : hex
      }).join('')
    }
    
    const primaryColor = rgbToHex(dominant.r, dominant.g, dominant.b)
    
    // Para a cor secundária, vamos usar preto ou branco dependendo da luminosidade da cor primária
    const luminosity = (0.299 * dominant.r + 0.587 * dominant.g + 0.114 * dominant.b) / 255
    const secondaryColor = luminosity > 0.5 ? '#000000' : '#FFFFFF'
    
    return {
      primary: primaryColor,
      secondary: secondaryColor
    }
  } catch (error) {
    console.error('Erro ao extrair cores:', error)
    // Retornar cores padrão em caso de erro
    return {
      primary: '#dc2626', // vermelho
      secondary: '#000000' // preto
    }
  }
}

// POST - Upload do logo da oficina
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 })
    }

    // Validar tipo de arquivo
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ 
        error: 'Tipo de arquivo não suportado. Use PNG, JPG, WEBP ou SVG.' 
      }, { status: 400 })
    }

    // Validar tamanho (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ 
        error: 'Arquivo muito grande. Máximo 5MB.' 
      }, { status: 400 })
    }

    // Converter file para buffer
    const buffer = Buffer.from(await file.arrayBuffer())
    
    // Extrair cores dominantes da imagem
    const colors = await extractDominantColors(buffer)
    
    // Fazer upload para S3
    const fileName = `logo-${Date.now()}-${file.name}`
    const logoPath = await uploadFile(buffer, fileName)

    return NextResponse.json({ 
      logoPath,
      corPrimaria: colors.primary,
      corSecundaria: colors.secondary
    }, { status: 201 })

  } catch (error: any) {
    console.error('Erro detalhado ao fazer upload do logo:', error)
    console.error('Stack trace:', error?.stack)
    
    // Retornar mensagem de erro mais detalhada
    const errorMessage = error?.message || 'Erro interno do servidor'
    
    return NextResponse.json({ 
      error: 'Erro ao fazer upload do logo',
      details: errorMessage 
    }, { status: 500 })
  }
}
