import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed do banco de dados (upsert - sem apagar dados)...')

  try {
    // Criar usuário de teste obrigatório (john@doe.com) via upsert
    const hashedPasswordTest = await bcrypt.hash('johndoe123', 10)
    const userTest = await prisma.user.upsert({
      where: { email: 'john@doe.com' },
      update: { password: hashedPasswordTest, role: 'admin' },
      create: {
        email: 'john@doe.com',
        password: hashedPasswordTest,
        name: 'Test Admin',
        role: 'admin',
      }
    })
    console.log('✓ Usuário de teste: john@doe.com')

    // Verificar se oficina do teste já existe
    const existingTestOficina = await prisma.oficina.findUnique({ where: { userId: userTest.id } })
    if (!existingTestOficina) {
      await prisma.oficina.create({
        data: {
          userId: userTest.id,
          nome: 'Test Admin Workshop',
          prazoValidadePadrao: 15,
        }
      })
      console.log('✓ Oficina de teste criada')
    } else {
      console.log('✓ Oficina de teste já existe')
    }

    // Vincular usuário de teste à oficina se não estiver vinculado
    if (!userTest.oficinaId) {
      const testOficina = await prisma.oficina.findUnique({ where: { userId: userTest.id } })
      if (testOficina) {
        await prisma.user.update({
          where: { id: userTest.id },
          data: { oficinaId: testOficina.id }
        })
      }
    }

    console.log('\n🎉 Seed concluído com sucesso!')
  } catch (error) {
    console.error('❌ Erro durante o seed:', error)
    throw error
  }
}

main()
  .catch((e) => {
    console.error('❌ Erro fatal:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
