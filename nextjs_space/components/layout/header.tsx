
"use client"

import { signOut, useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { LogOut, Wrench, User, DollarSign, Users, Download, Car, ClipboardList, Shield } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Header() {
  const { data: session } = useSession() || {}
  const [oficinaNome, setOficinaNome] = useState<string | null>(null)
  const [corPrimaria, setCorPrimaria] = useState<string>('#dc2626')
  const [corSecundaria, setCorSecundaria] = useState<string>('#000000')

  useEffect(() => {
    // Buscar dados da oficina do usuário
    const fetchOficina = async () => {
      try {
        const response = await fetch('/api/oficina')
        if (response.ok) {
          const data = await response.json()
          if (data.oficina) {
            setOficinaNome(data.oficina.nome || null)
            setCorPrimaria(data.oficina.corPrimaria || '#dc2626')
            setCorSecundaria(data.oficina.corSecundaria || '#000000')
            
            // Aplicar cores personalizadas como CSS variables no documento
            if (typeof document !== 'undefined') {
              document.documentElement.style.setProperty('--cor-primaria', data.oficina.corPrimaria || '#dc2626')
              document.documentElement.style.setProperty('--cor-secundaria', data.oficina.corSecundaria || '#000000')
            }
          }
        }
      } catch (error) {
        console.error('Erro ao buscar dados da oficina:', error)
      }
    }

    if (session?.user) {
      fetchOficina()
    }
  }, [session])

  const handleLogout = () => {
    signOut({ callbackUrl: "/login" })
  }

  const isAdmin = session?.user?.role === 'admin'
  const isSuperAdmin = session?.user?.role === 'super_admin'

  return (
    <header 
      className="border-b border-gray-800 sticky top-0 z-50 shadow-lg"
      style={{
        background: `linear-gradient(to right, ${corPrimaria}, ${corSecundaria})`
      }}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <div className="bg-white p-2 rounded-lg shadow-md">
              <Wrench className="h-5 w-5 text-red-600" />
            </div>
            <span className="text-xl font-bold text-white">
              {oficinaNome || "Sistema de Orçamentos"}
            </span>
          </Link>

          <div className="flex items-center space-x-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button 
                  className="flex items-center space-x-2 px-3 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                  aria-label="Menu do usuário"
                  data-testid="user-menu-button"
                  type="button"
                >
                  <User className="h-5 w-5" />
                  <span className="text-sm font-medium">{session?.user?.name || "Usuário"}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/oficina" className="cursor-pointer w-full">
                    <Wrench className="mr-2 h-4 w-4" />
                    <span>Configurar Oficina</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/ordens-servico" className="cursor-pointer w-full">
                    <ClipboardList className="mr-2 h-4 w-4" />
                    <span>Ordens de Serviço</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/clientes" className="cursor-pointer w-full">
                    <Users className="mr-2 h-4 w-4" />
                    <span>Clientes</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/veiculos" className="cursor-pointer w-full">
                    <Car className="mr-2 h-4 w-4" />
                    <span>Veículos</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/financeiro" className="cursor-pointer w-full">
                    <DollarSign className="mr-2 h-4 w-4" />
                    <span>Gerenciamento Financeiro</span>
                  </Link>
                </DropdownMenuItem>
                {(isAdmin || isSuperAdmin) && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Administração</DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/usuarios" className="cursor-pointer w-full">
                        <Users className="mr-2 h-4 w-4" />
                        <span>Gerenciar Usuários</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/backup" className="cursor-pointer w-full">
                        <Download className="mr-2 h-4 w-4" />
                        <span>Backup e Exportação</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                {isSuperAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-purple-600">Super Admin</DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link href="/super-admin" className="cursor-pointer w-full">
                        <Shield className="mr-2 h-4 w-4 text-purple-600" />
                        <span className="text-purple-600 font-medium">Painel Multi-Tenant</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleLogout} 
                  className="cursor-pointer text-red-600"
                  data-testid="logout-button"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  )
}
