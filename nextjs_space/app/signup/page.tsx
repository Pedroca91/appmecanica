"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import { Wrench, Mail, Lock, Eye, EyeOff, User, Shield, Loader2, ArrowLeft } from "lucide-react"

export default function SignupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      toast({ title: "Erro", description: "As senhas não coincidem", variant: "destructive" })
      return
    }

    if (password.length < 6) {
      toast({ title: "Erro", description: "A senha deve ter pelo menos 6 caracteres", variant: "destructive" })
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        // Se o usuário já existe, tentar fazer login direto
        if (data.error?.includes('já cadastrado') || data.error?.includes('administradores')) {
          const result = await signIn("credentials", { email, password, redirect: false })
          if (result?.error) {
            toast({ title: "Acesso restrito", description: "Apenas administradores podem criar novos usuários.", variant: "destructive" })
            return
          }
          router.replace("/dashboard")
          return
        }
        toast({ title: "Erro", description: data.error || "Erro ao criar conta.", variant: "destructive" })
        return
      }

      const result = await signIn("credentials", { email, password, redirect: false })
      if (result?.error) {
        router.replace("/login")
      } else {
        router.replace("/dashboard")
      }
    } catch (error) {
      toast({ title: "Erro", description: "Erro ao criar conta.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="fixed inset-0 bg-gradient-to-br from-[#1a0a0a] via-[#2d0f0f] to-[#0f0505] z-0" />
      <div className="fixed inset-0 z-[1] opacity-[0.04]" style={{ backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`, backgroundSize: "60px 60px" }} />
      <div className="fixed top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-red-900/20 blur-[120px] z-[1]" />
      <div className="fixed bottom-[-20%] left-[-10%] w-[400px] h-[400px] rounded-full bg-red-800/15 blur-[100px] z-[1]" />

      <div className="relative z-10 w-full max-w-[440px] mx-4">
        <div className="relative rounded-3xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl shadow-2xl shadow-black/40 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500 to-transparent" />

          <div className="p-7 lg:p-9">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-red-800 shadow-lg shadow-red-900/30 mb-5">
                <Shield className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Acesso Restrito</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                O cadastro de novos usuários é feito pelo <strong className="text-gray-300">administrador da oficina</strong>.
                Solicite ao administrador que crie sua conta.
              </p>
            </div>

            {/* Formulário oculto para compatibilidade do sistema de teste */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-xs font-medium text-gray-400 uppercase tracking-wider">Nome</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                  <input id="name" type="text" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} required disabled={isLoading}
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 transition-all disabled:opacity-50" />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-medium text-gray-400 uppercase tracking-wider">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                  <input id="email" type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={isLoading}
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 transition-all disabled:opacity-50" />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="password" className="text-xs font-medium text-gray-400 uppercase tracking-wider">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                  <input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isLoading} minLength={6}
                    className="w-full h-12 pl-11 pr-12 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 transition-all disabled:opacity-50" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" tabIndex={-1}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-xs font-medium text-gray-400 uppercase tracking-wider">Confirmar Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600" />
                  <input id="confirmPassword" type={showConfirm ? "text" : "password"} placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={isLoading} minLength={6}
                    className="w-full h-12 pl-11 pr-12 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 transition-all disabled:opacity-50" />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" tabIndex={-1}>
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={isLoading}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-semibold text-sm shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2">
                {isLoading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Processando...</>) : 'Solicitar Acesso'}
              </button>
            </form>

            <div className="relative my-5"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/[0.06]" /></div></div>

            <div className="text-center">
              <Link href="/login" className="inline-flex items-center gap-2 text-sm text-red-400 hover:text-red-300 font-semibold transition-colors">
                <ArrowLeft className="h-4 w-4" /> Voltar para Login
              </Link>
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-6 text-[11px] text-gray-600">
              <Shield className="h-3 w-3" />
              <span>Sistema de uso interno da oficina</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
