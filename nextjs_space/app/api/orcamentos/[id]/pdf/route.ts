
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { downloadFile } from '@/lib/s3'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orcamento = await prisma.orcamento.findUnique({
      where: { id: params.id },
      include: {
        servicos: true,
        pecas: true,
        user: {
          include: {
            oficina: true,
          },
        },
      },
    })

    if (!orcamento) {
      return NextResponse.json(
        { error: 'Orçamento não encontrado' },
        { status: 404 }
      )
    }

    // Buscar oficina do usuário
    let oficina = orcamento.user.oficina
    
    // Se não existe oficina, criar uma padrão ou buscar na tabela
    if (!oficina) {
      // Tentar buscar oficina pelo userId
      oficina = await prisma.oficina.findUnique({
        where: { userId: orcamento.userId }
      })
      
      // Se ainda não existe, criar uma oficina padrão temporária para o PDF
      if (!oficina) {
        oficina = {
          id: 'temp',
          userId: orcamento.userId,
          nome: 'Oficina Mecânica',
          endereco: null,
          telefone: null,
          email: null,
          cnpj: null,
          logoPath: null,
          corPrimaria: '#dc2626',
          corSecundaria: '#000000',
          prazoValidadePadrao: 15,
          observacoesPadrao: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ativo: true,
          slug: null,
          whatsapp: null,
          bannerPath: null,
          corFundo: null,
          corTexto: null,
          dominioPersonalizado: null,
          plano: 'basico',
          limiteUsuarios: 5,
          limiteOrcamentos: 100,
          limiteOS: 50,
          modulosAtivos: null,
          textoLoginTitulo: null,
          textoLoginSubtitulo: null,
        } as any
      }
    }

    // Oficina sempre existe neste ponto (fallback acima garante)
    const ofic = oficina!;

    // Baixar e processar logo se existir
    let logoBase64 = null
    if (ofic.logoPath) {
      try {
        console.log('[PDF] Baixando logo:', ofic.logoPath)
        const logoUrl = await downloadFile(ofic.logoPath)
        
        // Fazer download da imagem
        const response = await fetch(logoUrl)
        if (!response.ok) {
          throw new Error(`Falha ao baixar logo: ${response.status}`)
        }
        
        const arrayBuffer = await response.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)
        console.log('[PDF] Logo baixado:', buffer.byteLength, 'bytes')
        
        // Tentar usar Sharp se disponível, senão usar método alternativo
        try {
          const sharp = (await import('sharp')).default
          
          // Processar imagem com Sharp - converter para JPEG de alta qualidade
          const processedImage = await sharp(buffer)
            .resize(400, 300, {
              fit: 'inside',
              withoutEnlargement: true
            })
            .jpeg({ quality: 95 })
            .toBuffer()
          
          console.log('[PDF] Imagem processada com Sharp:', processedImage.byteLength, 'bytes')
          
          // Converter para base64 com data URI completo
          const base64 = processedImage.toString('base64')
          logoBase64 = `data:image/jpeg;base64,${base64}`
          
          console.log('[PDF] Logo preparado com sucesso usando Sharp')
        } catch (sharpError) {
          console.warn('[PDF] Sharp não disponível, usando método alternativo:', sharpError)
          
          // Fallback: usar a imagem original
          const base64 = buffer.toString('base64')
          
          // Detectar tipo de imagem pelo content-type
          const contentType = response.headers.get('content-type') || 'image/jpeg'
          const imageFormat = contentType.includes('png') ? 'image/png' : 'image/jpeg'
          
          logoBase64 = `data:${imageFormat};base64,${base64}`
          
          console.log('[PDF] Logo preparado com método alternativo')
        }
      } catch (error) {
        console.error('[PDF] Erro ao processar logo:', error)
        // Continuar sem o logo
      }
    } else {
      console.log('[PDF] Nenhum logo configurado')
    }

    // Criar PDF
    const doc = new jsPDF()
    
    // Converter cores hexadecimais para RGB
    const hexToRgb = (hex: string): [number, number, number] => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
      return result 
        ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
        : [220, 38, 38] // fallback para vermelho
    }
    
    // Configurar cores personalizadas da oficina
    const primaryColor = hexToRgb(ofic.corPrimaria || '#dc2626')
    const darkColor = hexToRgb(ofic.corSecundaria || '#262626')
    const secondaryColor = [100, 116, 139] as [number, number, number] // slate-500
    const successColor = [22, 163, 74] as [number, number, number] // green-600
    
    let yPos = 20

    // Header - Logo e Informações da Oficina com cores personalizadas
    doc.setFillColor(...darkColor)
    doc.rect(0, 0, 210, 45, 'F')
    
    // Adicionar logo no CANTO SUPERIOR DIREITO se disponível
    if (logoBase64) {
      try {
        console.log('[PDF] Adicionando logo ao PDF...')
        // Logo no canto superior direito com fundo branco para destacar
        doc.setFillColor(255, 255, 255)
        doc.roundedRect(160, 8, 42, 29, 2, 2, 'F')
        
        // Logo no canto superior direito (ajustado para caber dentro do quadrado branco)
        // Usando data URI completo com o método addImage do jsPDF
        doc.addImage(logoBase64, 'JPEG', 162, 10, 38, 25, undefined, 'FAST')
        console.log('[PDF] Logo adicionado com sucesso!')
      } catch (error) {
        console.error('[PDF] Erro ao adicionar logo ao PDF:', error)
        console.error('[PDF] Detalhes do erro:', error instanceof Error ? error.message : String(error))
      }
    } else {
      console.log('[PDF] Nenhum logo disponível para adicionar')
    }
    
    // Informações da oficina à esquerda
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(24)
    doc.setFont('helvetica', 'bold')
    doc.text(ofic.nome || 'Oficina Mecânica', 20, 20)
    
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    if (ofic.endereco) {
      doc.text(ofic.endereco, 20, 27)
    }
    if (ofic.telefone || ofic.email) {
      const contato = [ofic.telefone, ofic.email].filter(Boolean).join(' | ')
      doc.text(contato, 20, 33)
    }

    yPos = 55

    // Título do Orçamento
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text(`Orçamento #${orcamento.numero}`, 20, yPos)
    
    // Status Badge
    const statusColors = {
      PENDENTE: [234, 179, 8] as [number, number, number], // yellow-600
      APROVADO: [22, 163, 74] as [number, number, number], // green-600
      REJEITADO: [220, 38, 38] as [number, number, number], // red-600
    }
    
    const statusLabels = {
      PENDENTE: 'Pendente',
      APROVADO: 'Aprovado',
      REJEITADO: 'Rejeitado',
    }
    
    const statusColor = statusColors[orcamento.status as keyof typeof statusColors]
    doc.setFillColor(...statusColor)
    doc.roundedRect(150, yPos - 5, 40, 8, 2, 2, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(statusLabels[orcamento.status as keyof typeof statusLabels], 170, yPos, { align: 'center' })
    
    yPos += 10

    // Data de criação
    doc.setTextColor(...secondaryColor)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.text(`Data: ${new Date(orcamento.createdAt).toLocaleDateString('pt-BR')}`, 20, yPos)
    
    yPos += 15

    // Dados do Cliente e Veículo
    doc.setFillColor(249, 250, 251) // gray-50
    doc.rect(20, yPos, 85, 35, 'F')
    doc.rect(110, yPos, 85, 35, 'F')
    
    // Cliente
    doc.setTextColor(...primaryColor)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Cliente', 25, yPos + 7)
    
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(orcamento.clienteNome, 25, yPos + 14)
    
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    if (orcamento.clienteTelefone) {
      doc.text(`Tel: ${orcamento.clienteTelefone}`, 25, yPos + 20)
    }
    if (orcamento.clienteEmail) {
      doc.text(orcamento.clienteEmail, 25, yPos + 26)
    }
    
    // Veículo
    doc.setTextColor(...primaryColor)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Veículo', 115, yPos + 7)
    
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(orcamento.veiculoModelo, 115, yPos + 14)
    
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    if (orcamento.veiculoPlaca) {
      doc.text(`Placa: ${orcamento.veiculoPlaca}`, 115, yPos + 20)
    }
    
    yPos += 45

    // Serviços
    if (orcamento.servicos.length > 0) {
      doc.setTextColor(...primaryColor)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('Serviços', 20, yPos)
      yPos += 5

      const servicosData = orcamento.servicos.map((s: any) => [
        s.descricao,
        s.quantidade.toString(),
        `R$ ${Number(s.valorUnitario).toFixed(2)}`,
        `R$ ${Number(s.subtotal).toFixed(2)}`
      ])

      autoTable(doc, {
        startY: yPos,
        head: [['Descrição', 'Qtd', 'Valor Unit.', 'Subtotal']],
        body: servicosData,
        foot: [['', '', 'Subtotal Serviços:', `R$ ${Number(orcamento.subtotalServicos).toFixed(2)}`]],
        theme: 'grid',
        headStyles: {
          fillColor: primaryColor,
          fontSize: 10,
          fontStyle: 'bold',
        },
        footStyles: {
          fillColor: [243, 244, 246], // gray-100
          textColor: [0, 0, 0],
          fontSize: 10,
          fontStyle: 'bold',
        },
        styles: {
          fontSize: 9,
          cellPadding: 3,
        },
        columnStyles: {
          0: { cellWidth: 85 },
          1: { cellWidth: 20, halign: 'center' },
          2: { cellWidth: 35, halign: 'right' },
          3: { cellWidth: 35, halign: 'right' },
        },
      })

      yPos = (doc as any).lastAutoTable.finalY + 10
    }

    // Peças
    if (orcamento.pecas.length > 0) {
      if (yPos > 230) {
        doc.addPage()
        yPos = 20
      }

      doc.setTextColor(...primaryColor)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('Peças', 20, yPos)
      yPos += 5

      const pecasData = orcamento.pecas.map((p: any) => [
        p.descricao,
        p.quantidade.toString(),
        `R$ ${Number(p.valorUnitario).toFixed(2)}`,
        `R$ ${Number(p.subtotal).toFixed(2)}`
      ])

      autoTable(doc, {
        startY: yPos,
        head: [['Descrição', 'Qtd', 'Valor Unit.', 'Subtotal']],
        body: pecasData,
        foot: [['', '', 'Subtotal Peças:', `R$ ${Number(orcamento.subtotalPecas).toFixed(2)}`]],
        theme: 'grid',
        headStyles: {
          fillColor: primaryColor,
          fontSize: 10,
          fontStyle: 'bold',
        },
        footStyles: {
          fillColor: [243, 244, 246], // gray-100
          textColor: [0, 0, 0],
          fontSize: 10,
          fontStyle: 'bold',
        },
        styles: {
          fontSize: 9,
          cellPadding: 3,
        },
        columnStyles: {
          0: { cellWidth: 85 },
          1: { cellWidth: 20, halign: 'center' },
          2: { cellWidth: 35, halign: 'right' },
          3: { cellWidth: 35, halign: 'right' },
        },
      })

      yPos = (doc as any).lastAutoTable.finalY + 10
    }

    // Resumo Financeiro
    if (yPos > 220) {
      doc.addPage()
      yPos = 20
    }

    doc.setFillColor(...darkColor)
    doc.rect(20, yPos, 175, 35, 'F')
    
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    
    doc.text('Subtotal Serviços:', 30, yPos + 8)
    doc.text(`R$ ${Number(orcamento.subtotalServicos).toFixed(2)}`, 185, yPos + 8, { align: 'right' })
    
    doc.text('Subtotal Peças:', 30, yPos + 15)
    doc.text(`R$ ${Number(orcamento.subtotalPecas).toFixed(2)}`, 185, yPos + 15, { align: 'right' })
    
    doc.text('Mão de Obra:', 30, yPos + 22)
    doc.text(`R$ ${Number(orcamento.valorMaoObra).toFixed(2)}`, 185, yPos + 22, { align: 'right' })
    
    // Linha divisória
    doc.setDrawColor(255, 255, 255)
    doc.setLineWidth(0.5)
    doc.line(30, yPos + 25, 185, yPos + 25)
    
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text('TOTAL:', 30, yPos + 32)
    doc.text(`R$ ${Number(orcamento.valorTotal).toFixed(2)}`, 185, yPos + 32, { align: 'right' })
    
    yPos += 45

    // Validade
    doc.setTextColor(...secondaryColor)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'italic')
    doc.text(`Validade: ${orcamento.prazoValidade} dias`, 20, yPos)
    
    yPos += 10

    // Observações
    if (orcamento.observacoes) {
      if (yPos > 240) {
        doc.addPage()
        yPos = 20
      }

      doc.setTextColor(...primaryColor)
      doc.setFontSize(12)
      doc.setFont('helvetica', 'bold')
      doc.text('Observações', 20, yPos)
      
      yPos += 7
      
      doc.setTextColor(0, 0, 0)
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      
      const observacoesLines = doc.splitTextToSize(orcamento.observacoes, 175)
      doc.text(observacoesLines, 20, yPos)
    }

    // Footer
    const pageCount = doc.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      doc.setTextColor(...secondaryColor)
      doc.setFontSize(8)
      doc.setFont('helvetica', 'italic')
      doc.text(
        `Página ${i} de ${pageCount}`,
        105,
        290,
        { align: 'center' }
      )
    }

    // Gerar PDF como buffer
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'))

    // Retornar PDF
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Orcamento_${orcamento.numero}.pdf"`,
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    console.error('Erro ao gerar PDF:', error)
    return NextResponse.json(
      { error: 'Erro ao gerar PDF' },
      { status: 500 }
    )
  }
}
