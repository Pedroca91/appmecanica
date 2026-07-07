export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { tenantWhere } from '@/lib/tenant'
import { uploadFile, downloadFile, deleteFile } from '@/lib/s3'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const os = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!os) return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })

    const fotos = await prisma.fotoVistoria.findMany({
      where: { ordemServicoId: params.id },
      orderBy: { createdAt: 'desc' }
    })

    const fotosWithUrls = await Promise.all(
      fotos.map(async (foto) => {
        try {
          const signedUrl = await downloadFile(foto.url)
          return { ...foto, signedUrl }
        } catch {
          return { ...foto, signedUrl: '' }
        }
      })
    )

    return NextResponse.json({ fotos: fotosWithUrls })
  } catch (error) {
    console.error('[Fotos] Erro:', error)
    return NextResponse.json({ error: 'Erro ao buscar fotos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const os = await prisma.ordemServico.findFirst({ where: { id: params.id, ...tw } })
    if (!os) return NextResponse.json({ error: 'OS não encontrada' }, { status: 404 })

    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const categoria = formData.get('categoria') as string || 'Outros'
    const descricao = formData.get('descricao') as string || ''
    const vistoriaId = formData.get('vistoriaId') as string || null
    const visivelCliente = formData.get('visivelCliente') === 'true'

    if (!files.length) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 })
    }

    // Verificar se vistoria está finalizada
    if (vistoriaId) {
      const vistoria = await prisma.vistoria.findFirst({ where: { id: vistoriaId } })
      if (vistoria && ['FINALIZADA', 'ASSINADA'].includes(vistoria.status) && (session.user as any).role !== 'admin') {
        return NextResponse.json({ error: 'Vistoria já finalizada. Não é possível adicionar fotos.' }, { status: 400 })
      }
    }

    const createdPhotos = []

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer())
      const fileName = `os_${os.numero}_${Date.now()}_${file.name}`
      const cloudPath = await uploadFile(buffer, fileName)

      const foto = await prisma.fotoVistoria.create({
        data: {
          ordemServicoId: params.id,
          vistoriaId: vistoriaId || null,
          url: cloudPath,
          tipoArquivo: file.type || 'image/jpeg',
          categoria,
          descricao: descricao || null,
          visivelCliente,
        }
      })

      const signedUrl = await downloadFile(cloudPath)
      createdPhotos.push({ ...foto, signedUrl })
    }

    return NextResponse.json({ fotos: createdPhotos }, { status: 201 })
  } catch (error) {
    console.error('[Fotos] Erro ao upload:', error)
    return NextResponse.json({ error: 'Erro ao fazer upload de fotos' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const tw = tenantWhere(session)

    const { searchParams } = new URL(request.url)
    const fotoId = searchParams.get('fotoId')
    if (!fotoId) return NextResponse.json({ error: 'fotoId obrigatório' }, { status: 400 })

    const foto = await prisma.fotoVistoria.findFirst({
      where: { id: fotoId, ordemServicoId: params.id },
      include: { vistoria: true }
    })
    if (!foto) return NextResponse.json({ error: 'Foto não encontrada' }, { status: 404 })

    // Check if vistoria is finalized
    if (foto.vistoria && ['FINALIZADA', 'ASSINADA'].includes(foto.vistoria.status) && (session.user as any).role !== 'admin') {
      return NextResponse.json({ error: 'Não é possível excluir fotos de vistoria finalizada' }, { status: 400 })
    }

    try { await deleteFile(foto.url) } catch (e) { console.error('Erro ao deletar arquivo do S3:', e) }
    await prisma.fotoVistoria.delete({ where: { id: fotoId } })

    return NextResponse.json({ message: 'Foto excluída' })
  } catch (error) {
    console.error('[Fotos] Erro ao excluir:', error)
    return NextResponse.json({ error: 'Erro ao excluir foto' }, { status: 500 })
  }
}
