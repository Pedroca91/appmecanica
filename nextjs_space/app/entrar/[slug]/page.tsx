"use client"

import { useState, useEffect } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import {
  Wrench, Mail, Lock, Eye, EyeOff, Shield, Loader2, ChevronRight
} from "lucide-react"

interface OficinaData {
  id: string
  nome: string
  slug: string
  logoUrl: string | null
  corPrimaria: string | null
  corSecundaria: string | null
  corFundo: string | null
  corTexto: string | null
  textoLoginTitulo: string | null
  textoLoginSubtitulo: string | null
}

export default function LoginOficinaPage() {
  const router = useRouter()
  const params = useParams()
  const slug = params.slug as string
  const { toast } = useToast()

  const [oficina, setOficina] = useState<OficinaData | null>(null)
  const [loadingOficina, setLoadingOficina] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    fetch(`/api/oficina-publica/${slug}`)
      .then(res => {
        if (!res.ok) throw new Error('not found')
        return res.json()
      })
      .then(data => setOficina(data.oficina))
      .catch(() => setNotFound(true))
      .finally(() => setLoadingOficina(false))
  }, [slug])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const result = await signIn("credentials", { email, password, redirect: false })
      if (result?.error) {
        toast({ title: "Erro ao fazer login", description: "Email ou senha inválidos", variant: "destructive" })
      } else {
        toast({ title: "Login realizado com sucesso!", description: "Redirecionando..." })
        const sessionRes = await fetch('/api/auth/session')
        const sessionData = await sessionRes.json()
        if (sessionData?.user?.role === 'super_admin') {
          router.replace("/super-admin")
        } else {
          router.replace("/dashboard")
        }
      }
    } catch (error) {
      toast({ title: "Erro ao fazer login", description: "Ocorreu um erro. Tente novamente.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  if (loadingOficina) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <Loader2 className="h-8 w-8 animate-spin text-red-500" />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Oficina não encontrada</h1>
          <p className="text-gray-400 mb-4">A oficina solicitada não existe ou está desativada.</p>
          <a href="/login" className="text-red-400 hover:text-red-300 font-medium">Ir para login padrão</a>
        </div>
      </div>
    )
  }

  const primary = oficina?.corPrimaria || '#dc2626'
  const secondary = oficina?.corSecundaria || '#000000'
  const bgColor = oficina?.corFundo || '#1a0a0a'
  const textColor = oficina?.corTexto || '#ffffff'

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background dinâmico */}
      <div className="fixed inset-0 z-0" style={{ background: `linear-gradient(135deg, ${bgColor}, ${adjustColor(bgColor, 20)}, ${bgColor})` }} />
      <div className="fixed inset-0 z-[1] opacity-[0.04]" style={{ backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`, backgroundSize: '60px 60px' }} />
      <div className="fixed top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full blur-[120px] z-[1]" style={{ backgroundColor: `${primary}20` }} />
      <div className="fixed bottom-[-20%] left-[-10%] w-[400px] h-[400px] rounded-full blur-[100px] z-[1]" style={{ backgroundColor: `${primary}15` }} />

      <div className="relative z-10 w-full max-w-[420px] mx-4">
        {/* Card */}
        <div className="relative rounded-3xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl shadow-2xl shadow-black/40 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${primary}, transparent)` }} />

          <div className="p-7 lg:p-9">
            {/* Logo/Header */}
            <div className="text-center mb-8">
              {oficina?.logoUrl ? (
                <img src={oficina.logoUrl} alt={oficina.nome} className="h-16 mx-auto mb-4 object-contain" />
              ) : (
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl shadow-lg mb-5" style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}>
                  <Wrench className="h-7 w-7 text-white" />
                </div>
              )}
              <h3 className="text-xl font-bold mb-1" style={{ color: textColor }}>{oficina?.nome || 'Oficina'}</h3>
              <p className="text-sm text-gray-500">
                {oficina?.textoLoginSubtitulo || 'Entre para gerenciar sua oficina'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-medium text-gray-400 uppercase tracking-wider">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                  <input id="email" type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={isLoading} className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 transition-all disabled:opacity-50" style={{ '--tw-ring-color': `${primary}66` } as any} />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-xs font-medium text-gray-400 uppercase tracking-wider">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                  <input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isLoading} className="w-full h-12 pl-11 pr-12 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 transition-all disabled:opacity-50" style={{ '--tw-ring-color': `${primary}66` } as any} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors" tabIndex={-1}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={isLoading} className="w-full h-12 rounded-xl text-white font-semibold text-sm shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group" style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}>
                {isLoading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Entrando...</>
                ) : (
                  <>Entrar <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" /></>
                )}
              </button>
            </form>

            <div className="flex items-center justify-center gap-1.5 mt-6 text-[11px] text-gray-600">
              <Shield className="h-3 w-3" />
              <span>Acesso seguro para usuários autorizados</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function adjustColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, Math.max(0, (num >> 16) + amount))
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amount))
  const b = Math.min(255, Math.max(0, (num & 0x0000FF) + amount))
  return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`
}
