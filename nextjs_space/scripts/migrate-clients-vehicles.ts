// Script de migração segura: Cria clientes e veículos a partir dos orçamentos existentes
// NAO apaga nenhum dado existente

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('=== MIGRAÇÃO SEGURA: Clientes e Veículos ===')
  console.log('')

  // Verificar dados antes
  const countBefore = {
    orcamentos: await prisma.orcamento.count(),
    pecas: await prisma.itemPeca.count(),
    servicos: await prisma.itemServico.count(),
    pagamentos: await prisma.pagamento.count(),
    users: await prisma.user.count(),
    oficinas: await prisma.oficina.count(),
  }
  console.log('Dados ANTES da migração:', countBefore)

  // Buscar todos os orçamentos
  const orcamentos = await prisma.orcamento.findMany({
    orderBy: { createdAt: 'asc' }
  })

  console.log(`\nProcessando ${orcamentos.length} orçamentos...`)

  // Mapas para evitar duplicação
  // Chave: `${userId}|${nome_normalizado}|${telefone}|${email}`
  const clientesMap = new Map<string, string>() // chave -> clienteId
  // Chave: `${clienteId}|${modelo_normalizado}|${placa}`
  const veiculosMap = new Map<string, string>() // chave -> veiculoId

  let clientesCriados = 0
  let veiculosCriados = 0
  let orcamentosVinculados = 0

  for (const orc of orcamentos) {
    // --- CLIENTE ---
    const nomeNorm = orc.clienteNome.trim().toLowerCase()
    const telNorm = (orc.clienteTelefone || '').trim()
    const emailNorm = (orc.clienteEmail || '').trim().toLowerCase()
    
    // Chave de deduplicação por userId + nome (principal criterio)
    const clienteKey = `${orc.userId}|${nomeNorm}`
    
    let clienteId = clientesMap.get(clienteKey)
    
    if (!clienteId) {
      // Criar novo cliente
      const cliente = await prisma.cliente.create({
        data: {
          userId: orc.userId,
          nome: orc.clienteNome.trim(),
          telefone: telNorm || null,
          email: emailNorm || null,
        }
      })
      clienteId = cliente.id
      clientesMap.set(clienteKey, clienteId)
      clientesCriados++
    } else {
      // Atualizar telefone/email se estiver vazio no cliente existente
      const clienteExistente = await prisma.cliente.findUnique({ where: { id: clienteId } })
      if (clienteExistente) {
        const updates: any = {}
        if (!clienteExistente.telefone && telNorm) updates.telefone = telNorm
        if (!clienteExistente.email && emailNorm) updates.email = emailNorm
        if (Object.keys(updates).length > 0) {
          await prisma.cliente.update({ where: { id: clienteId }, data: updates })
        }
      }
    }

    // --- VEÍCULO ---
    const modeloNorm = orc.veiculoModelo.trim().toLowerCase()
    const placaNorm = (orc.veiculoPlaca || '').trim().toUpperCase()
    
    const veiculoKey = `${clienteId}|${modeloNorm}|${placaNorm}`
    let veiculoId = veiculosMap.get(veiculoKey)
    
    if (!veiculoId) {
      const veiculo = await prisma.veiculo.create({
        data: {
          userId: orc.userId,
          clienteId: clienteId,
          modelo: orc.veiculoModelo.trim(),
          placa: placaNorm || null,
        }
      })
      veiculoId = veiculo.id
      veiculosMap.set(veiculoKey, veiculoId)
      veiculosCriados++
    }

    // --- VINCULAR ORCAMENTO ---
    await prisma.orcamento.update({
      where: { id: orc.id },
      data: {
        clienteId: clienteId,
        veiculoId: veiculoId,
      }
    })
    orcamentosVinculados++
  }

  console.log(`\n=== RESULTADO DA MIGRAÇÃO ==="`)
  console.log(`Clientes criados: ${clientesCriados}`)
  console.log(`Veículos criados: ${veiculosCriados}`)
  console.log(`Orçamentos vinculados: ${orcamentosVinculados}`)

  // Verificar dados depois
  const countAfter = {
    orcamentos: await prisma.orcamento.count(),
    pecas: await prisma.itemPeca.count(),
    servicos: await prisma.itemServico.count(),
    pagamentos: await prisma.pagamento.count(),
    users: await prisma.user.count(),
    oficinas: await prisma.oficina.count(),
    clientes: await prisma.cliente.count(),
    veiculos: await prisma.veiculo.count(),
  }
  console.log('\nDados DEPOIS da migração:', countAfter)

  // Validar integridade
  console.log('\n=== VALIDAÇÃO ==="')
  const ok = (
    countAfter.orcamentos === countBefore.orcamentos &&
    countAfter.pecas === countBefore.pecas &&
    countAfter.servicos === countBefore.servicos &&
    countAfter.pagamentos === countBefore.pagamentos &&
    countAfter.users === countBefore.users &&
    countAfter.oficinas === countBefore.oficinas
  )
  
  if (ok) {
    console.log('✅ TODOS OS DADOS ANTIGOS PRESERVADOS!')
  } else {
    console.log('❌ ATENÇÃO: Diferença detectada! Verificar manualmente.')
  }

  // Verificar orcamentos vinculados
  const orcSemCliente = await prisma.orcamento.count({ where: { clienteId: null } })
  const orcSemVeiculo = await prisma.orcamento.count({ where: { veiculoId: null } })
  console.log(`Orçamentos sem clienteId: ${orcSemCliente}`)
  console.log(`Orçamentos sem veiculoId: ${orcSemVeiculo}`)
}

main()
  .catch(e => {
    console.error('ERRO na migração:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
