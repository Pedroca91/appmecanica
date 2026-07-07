import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('=== MIGRAÇÃO MULTI-TENANT ===')
  console.log('')

  // 1. Contagem ANTES
  console.log('--- CONTAGEM ANTES DA MIGRAÇÃO ---')
  const before = {
    users: await prisma.user.count(),
    oficinas: await prisma.oficina.count(),
    clientes: await prisma.cliente.count(),
    veiculos: await prisma.veiculo.count(),
    orcamentos: await prisma.orcamento.count(),
    ordensServico: await prisma.ordemServico.count(),
    pagamentos: await prisma.pagamento.count(),
    itensServicos: await prisma.itemServico.count(),
    itensPecas: await prisma.itemPeca.count(),
    fotosVistoria: await prisma.fotoVistoria.count(),
    vistorias: await prisma.vistoria.count(),
    avarias: await prisma.avaria.count(),
    pecasDefeito: await prisma.pecaDefeito.count(),
  }
  console.table(before)

  // 2. Encontrar ou criar a oficina Chefe Du Service
  let chefeDu = await prisma.oficina.findFirst({
    where: {
      OR: [
        { nome: { contains: 'Chefe', mode: 'insensitive' } },
        { nome: { contains: 'chefe du', mode: 'insensitive' } },
      ]
    }
  })

  if (!chefeDu) {
    // Pegar a primeira oficina como principal
    chefeDu = await prisma.oficina.findFirst({ orderBy: { createdAt: 'asc' } })
  }

  if (!chefeDu) {
    console.error('Nenhuma oficina encontrada!')
    return
  }

  console.log(`\nOficina principal encontrada: "${chefeDu.nome}" (${chefeDu.id})`)

  // 3. Atualizar oficina Chefe Du Service com campos multi-tenant
  await prisma.oficina.update({
    where: { id: chefeDu.id },
    data: {
      slug: 'chefe-du-service',
      whatsapp: chefeDu.telefone || null,
      corFundo: '#1a0a0a',
      corTexto: '#ffffff',
      ativo: true,
      plano: 'premium',
      limiteUsuarios: 10,
      textoLoginTitulo: 'Gestão completa para sua oficina',
      textoLoginSubtitulo: 'Controle orçamentos, clientes, veículos, ordens de serviço, vistorias e financeiro em uma única plataforma.',
    }
  })
  console.log('Oficina Chefe Du Service atualizada com slug e configurações multi-tenant.')

  // 4. Vincular o usuário owner à oficina (setar oficinaId no User)
  if (chefeDu.userId) {
    await prisma.user.update({
      where: { id: chefeDu.userId },
      data: { 
        oficinaId: chefeDu.id,
        role: 'admin' // Garantir que o owner é admin
      }
    })
    console.log(`Usuário owner vinculado (oficinaId = ${chefeDu.id})`)
  }

  // 5. Vincular TODOS os usuários que possuem oficina (por Oficina.userId)
  const allOficinas = await prisma.oficina.findMany()
  for (const ofc of allOficinas) {
    if (ofc.userId) {
      // Se o usuário ainda não tem oficinaId, setar
      await prisma.user.updateMany({
        where: { id: ofc.userId, oficinaId: null },
        data: { oficinaId: ofc.id }
      })
    }
  }
  console.log('Todos os usuários vinculados às suas oficinas.')

  // 6. Para cada usuário com oficinaId, vincular seus dados
  const usersWithOficina = await prisma.user.findMany({
    where: { oficinaId: { not: null } },
    select: { id: true, oficinaId: true }
  })

  for (const user of usersWithOficina) {
    const uid = user.id
    const oid = user.oficinaId!

    // Clientes
    await prisma.cliente.updateMany({
      where: { userId: uid, oficinaId: null },
      data: { oficinaId: oid }
    })

    // Veículos
    await prisma.veiculo.updateMany({
      where: { userId: uid, oficinaId: null },
      data: { oficinaId: oid }
    })

    // Orçamentos
    await prisma.orcamento.updateMany({
      where: { userId: uid, oficinaId: null },
      data: { oficinaId: oid }
    })

    // Ordens de Serviço
    await prisma.ordemServico.updateMany({
      where: { userId: uid, oficinaId: null },
      data: { oficinaId: oid }
    })
  }
  console.log('Dados de todos os usuários vinculados às suas oficinas.')

  // 7. Criar usuário Super Admin (se não existir)
  const superAdminEmail = 'Chefedu150@icloud.com'
  let superAdmin = await prisma.user.findUnique({
    where: { email: superAdminEmail }
  })

  if (superAdmin) {
    // Promover para super_admin e vincular à Chefe Du Service
    await prisma.user.update({
      where: { id: superAdmin.id },
      data: { 
        role: 'super_admin',
        oficinaId: chefeDu.id
      }
    })
    console.log(`Usuário ${superAdminEmail} promovido a super_admin.`)
  } else {
    // Criar super admin
    const hashedPassword = await bcrypt.hash('senha123', 12)
    superAdmin = await prisma.user.create({
      data: {
        name: 'Super Admin',
        email: superAdminEmail,
        password: hashedPassword,
        role: 'super_admin',
        oficinaId: chefeDu.id,
      }
    })
    console.log(`Super Admin criado: ${superAdminEmail}`)
  }

  // 8. Contagem DEPOIS
  console.log('')
  console.log('--- CONTAGEM DEPOIS DA MIGRAÇÃO ---')
  const after = {
    users: await prisma.user.count(),
    oficinas: await prisma.oficina.count(),
    clientes: await prisma.cliente.count(),
    veiculos: await prisma.veiculo.count(),
    orcamentos: await prisma.orcamento.count(),
    ordensServico: await prisma.ordemServico.count(),
    pagamentos: await prisma.pagamento.count(),
    itensServicos: await prisma.itemServico.count(),
    itensPecas: await prisma.itemPeca.count(),
    fotosVistoria: await prisma.fotoVistoria.count(),
    vistorias: await prisma.vistoria.count(),
    avarias: await prisma.avaria.count(),
    pecasDefeito: await prisma.pecaDefeito.count(),
  }
  console.table(after)

  // 9. Validar que nenhum dado foi perdido
  console.log('')
  console.log('--- VALIDAÇÃO ---')
  let allGood = true
  for (const key of Object.keys(before) as Array<keyof typeof before>) {
    if (before[key] !== after[key] && key !== 'users') {
      console.error(`❌ ${key}: antes=${before[key]}, depois=${after[key]}`)
      allGood = false
    } else {
      console.log(`✅ ${key}: ${after[key]}`)
    }
  }

  // Verificar vinculação de clientes da Chefe Du
  const clientesVinculados = await prisma.cliente.count({ where: { oficinaId: chefeDu.id } })
  const clientesSemOficina = await prisma.cliente.count({ where: { oficinaId: null } })
  console.log(`\nClientes vinculados à Chefe Du: ${clientesVinculados}`)
  console.log(`Clientes sem oficina: ${clientesSemOficina}`)

  const orcamentosVinculados = await prisma.orcamento.count({ where: { oficinaId: chefeDu.id } })
  console.log(`Orçamentos vinculados à Chefe Du: ${orcamentosVinculados}`)

  if (allGood) {
    console.log('\n✅ MIGRAÇÃO CONCLUÍDA COM SUCESSO! Nenhum dado perdido.')
  } else {
    console.error('\n❌ ATENÇÃO: Diferença nas contagens detectada!')
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
