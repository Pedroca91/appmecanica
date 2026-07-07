"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import {
  Wrench,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ClipboardList,
  DollarSign,
  Shield,
  Settings,
  Loader2,
  ChevronRight
} from "lucide-react"

const benefits = [
  {
    icon: Shield,
    title: "Multi-oficinas",
    desc: "Gerencie diversas oficinas a partir de uma única plataforma centralizada."
  },
  {
    icon: Settings,
    title: "Super Admin",
    desc: "Painel completo para administrar oficinas, usuários e permissões."
  },
  {
    icon: ClipboardList,
    title: "Gestão operacional",
    desc: "Orçamentos, ordens de serviço, vistorias e muito mais em um só lugar."
  },
  {
    icon: DollarSign,
    title: "Controle financeiro",
    desc: "Acompanhe pagamentos, receitas e pendências de cada oficina."
  }
]

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        toast({
          title: "Erro ao fazer login",
          description: "Email ou senha inválidos",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Login realizado com sucesso!",
          description: "Redirecionando...",
        })
        // Buscar sessão para verificar role
        const sessionRes = await fetch('/api/auth/session')
        const sessionData = await sessionRes.json()
        if (sessionData?.user?.role === 'super_admin') {
          router.replace("/super-admin")
        } else {
          router.replace("/dashboard")
        }
      }
    } catch (error) {
      toast({
        title: "Erro ao fazer login",
        description: "Ocorreu um erro. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-[#0a0a1a] via-[#0f0f2d] to-[#050510] z-0" />

      {/* Decorative grid overlay */}
      <div
        className="fixed inset-0 z-[1] opacity-[0.04]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px"
        }}
      />

      {/* Decorative glowing orbs */}
      <div className="fixed top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-blue-900/20 blur-[120px] z-[1]" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-800/15 blur-[100px] z-[1]" />
      <div className="fixed top-[40%] left-[50%] w-[300px] h-[300px] rounded-full bg-blue-700/10 blur-[80px] z-[1]" />

      {/* LEFT SIDE — Institutional / Marketing */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-6 py-10 lg:px-16 lg:py-16">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3 mb-8 lg:mb-12">
          <div className="relative">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-800 p-3 rounded-2xl shadow-lg shadow-indigo-900/40">
              <Wrench className="h-7 w-7 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight">Gestão de Oficinas Mecânicas LP</h1>
            <p className="text-[11px] text-blue-300/60 font-medium tracking-widest uppercase">Plataforma de gestão para oficinas mecânicas</p>
          </div>
        </div>

        {/* Main headline */}
        <div className="mb-8 lg:mb-12">
          <h2 className="text-3xl lg:text-5xl font-extrabold text-white leading-tight mb-4">
            Gerencie oficinas<br />
            <span className="bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
              em uma única plataforma
            </span>
          </h2>
          <p className="text-base lg:text-lg text-gray-400 max-w-lg leading-relaxed">
            Controle oficinas, usuários, orçamentos, ordens de serviço, vistorias e financeiro com segurança.
          </p>
        </div>

        {/* Benefit cards — hidden on small mobile, shown on sm+ */}
        <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4 max-w-xl">
          {benefits.map((b, i) => (
            <div
              key={i}
              className="group relative rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-md p-4 lg:p-5 transition-all duration-300 hover:bg-white/[0.07] hover:border-blue-500/20 hover:shadow-lg hover:shadow-indigo-900/10"
            >
              <div className="flex items-start gap-3">
                <div className="shrink-0 bg-gradient-to-br from-blue-600/20 to-indigo-800/20 p-2.5 rounded-xl border border-blue-500/10 group-hover:border-blue-500/30 transition-colors">
                  <b.icon className="h-5 w-5 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white mb-1">{b.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Floating decorative elements */}
        <div className="hidden lg:block absolute bottom-12 left-16">
          <div className="flex items-center gap-2 text-gray-600 text-xs">
            <Settings className="h-3.5 w-3.5 animate-[spin_8s_linear_infinite]" />
            <span>Tecnologia para oficinas inteligentes</span>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE — Login Card */}
      <div className="relative z-10 flex items-center justify-center px-6 py-10 lg:py-16 lg:px-16 lg:w-[480px] xl:w-[520px]">
        <div className="w-full max-w-[400px]">
          {/* Login Card */}
          <div className="relative rounded-3xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl shadow-2xl shadow-black/40 overflow-hidden">
            {/* Top accent line */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent" />

            <div className="p-7 lg:p-9">
              {/* Card header */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-800 shadow-lg shadow-indigo-900/30 mb-5">
                  <Wrench className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-1.5">Acesse sua conta</h3>
                <p className="text-sm text-gray-500">Entre para gerenciar sua oficina ou plataforma</p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div className="space-y-2">
                  <label htmlFor="email" className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                    <input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/40 transition-all disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label htmlFor="password" className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      className="w-full h-12 pl-11 pr-12 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500/40 transition-all disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-indigo-900/30 hover:shadow-indigo-800/40 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    <>
                      Entrar
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/[0.06]" />
                </div>
              </div>

              {/* Sign up link */}
              <div className="text-center">
                <p className="text-sm text-gray-500">
                  Não tem uma conta?{" "}
                  <Link
                    href="/signup"
                    className="text-blue-400 hover:text-blue-300 font-semibold transition-colors"
                  >
                    Cadastre-se
                  </Link>
                </p>
              </div>

              {/* Security badge */}
              <div className="flex items-center justify-center gap-1.5 mt-6 text-[11px] text-gray-600">
                <Shield className="h-3 w-3" />
                <span>Acesso seguro para usuários autorizados.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
