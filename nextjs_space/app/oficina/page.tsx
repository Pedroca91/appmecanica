
'use client'

import { useState, useEffect, useRef } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { 
  Building2, 
  Upload, 
  Save, 
  Image as ImageIcon,
  Trash2,
  Users,
  ArrowRight,
  Shield
} from 'lucide-react'
import { Oficina } from '@/lib/types'
import { useToast } from '@/hooks/use-toast'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'

export default function OficinaPage() {
  const { toast } = useToast()
  const { data: session } = useSession() || {}
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [oficina, setOficina] = useState<Oficina | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  
  const isAdmin = session?.user?.role === 'admin'
  
  const [form, setForm] = useState({
    nome: '',
    endereco: '',
    telefone: '',
    email: '',
    cnpj: '',
    logoPath: '',
    corPrimaria: '#dc2626',
    corSecundaria: '#000000',
    prazoValidadePadrao: 15,
    observacoesPadrao: ''
  })

  // Carregar dados da oficina
  useEffect(() => {
    const fetchOficina = async () => {
      try {
        const response = await fetch('/api/oficina')
        const data = await response.json()
        
        if (data.oficina) {
          setOficina(data.oficina)
          setForm({
            nome: data.oficina.nome || '',
            endereco: data.oficina.endereco || '',
            telefone: data.oficina.telefone || '',
            email: data.oficina.email || '',
            cnpj: data.oficina.cnpj || '',
            logoPath: data.oficina.logoPath || '',
            corPrimaria: data.oficina.corPrimaria || '#dc2626',
            corSecundaria: data.oficina.corSecundaria || '#000000',
            prazoValidadePadrao: data.oficina.prazoValidadePadrao || 15,
            observacoesPadrao: data.oficina.observacoesPadrao || ''
          })

          // Se há logo, buscar URL assinada
          if (data.oficina.logoPath) {
            try {
              const logoResponse = await fetch(`/api/oficina/logo?path=${encodeURIComponent(data.oficina.logoPath)}`)
              if (logoResponse.ok) {
                const logoData = await logoResponse.json()
                setLogoUrl(logoData.url)
              }
            } catch (error) {
              console.error('Erro ao carregar logo:', error)
            }
          }
        }
      } catch (error) {
        console.error('Erro ao buscar dados da oficina:', error)
      }
    }

    fetchOficina()
  }, [])

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    setUploadingLogo(true)
    
    try {
      const response = await fetch('/api/oficina/upload-logo', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Erro ao fazer upload')
      }

      const data = await response.json()
      
      setForm(prev => ({ 
        ...prev, 
        logoPath: data.logoPath,
        corPrimaria: data.corPrimaria,
        corSecundaria: data.corSecundaria
      }))
      
      // Obter URL assinada para preview
      const logoResponse = await fetch(`/api/oficina/logo?path=${encodeURIComponent(data.logoPath)}`)
      if (logoResponse.ok) {
        const logoData = await logoResponse.json()
        setLogoUrl(logoData.url)
      }

      toast({
        title: "Sucesso!",
        description: "Logo enviado com sucesso. Cores personalizadas extraídas!"
      })

    } catch (error: any) {
      console.error('Erro ao fazer upload:', error)
      
      let errorMessage = "Erro ao fazer upload do logo."
      
      // Tentar pegar mensagem de erro mais específica
      if (error.message) {
        errorMessage = error.message
      }
      
      toast({
        title: "Erro no Upload",
        description: errorMessage,
        variant: "destructive"
      })
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleRemoveLogo = () => {
    setForm(prev => ({ ...prev, logoPath: '' }))
    setLogoUrl(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!form.nome) {
      toast({
        title: "Erro",
        description: "O nome da oficina é obrigatório.",
        variant: "destructive"
      })
      return
    }

    setLoading(true)
    
    try {
      const response = await fetch('/api/oficina', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })

      if (!response.ok) throw new Error('Erro ao salvar dados')

      const data = await response.json()
      setOficina(data.oficina)
      
      toast({
        title: "Sucesso!",
        description: "Dados da oficina salvos com sucesso."
      })
      
    } catch (error) {
      console.error('Erro ao salvar dados:', error)
      toast({
        title: "Erro",
        description: "Não foi possível salvar os dados. Tente novamente.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Configurar Oficina</h1>
            <p className="text-muted-foreground">
              Configure os dados da sua oficina que aparecerão nos orçamentos
            </p>
          </div>
        </div>

        {/* Admin Section - Gerenciar Usuários */}
        {isAdmin && (
          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-blue-900">
                    <Shield className="h-5 w-5" />
                    Área de Administração
                  </CardTitle>
                  <CardDescription className="text-blue-700">
                    Gerencie os usuários e suas permissões no sistema
                  </CardDescription>
                </div>
                <Link href="/admin/usuarios">
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Users className="h-4 w-4 mr-2" />
                    Gerenciar Usuários
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-blue-100">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Criar Usuários</p>
                    <p className="text-xs text-gray-600">Adicione novos usuários ao sistema</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-blue-100">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Shield className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Controlar Acessos</p>
                    <p className="text-xs text-gray-600">Gerencie permissões e funções</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Logo da Oficina */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Logo da Oficina
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                {/* Preview do Logo */}
                <div className="flex-shrink-0">
                  {logoUrl ? (
                    <div className="relative">
                      <div className="w-32 h-32 border-2 border-border rounded-lg overflow-hidden bg-muted">
                        <Image
                          src={logoUrl}
                          alt="Logo da oficina"
                          width={128}
                          height={128}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-background border"
                        onClick={handleRemoveLogo}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  ) : (
                    <div className="w-32 h-32 border-2 border-dashed border-border rounded-lg flex items-center justify-center bg-muted">
                      <ImageIcon className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                </div>

                {/* Upload */}
                <div className="flex-1 space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Fazer upload do logo</p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Formatos aceitos: PNG, JPG, WEBP, SVG (máximo 5MB)
                    </p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingLogo}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        {uploadingLogo ? 'Enviando...' : 'Escolher Arquivo'}
                      </Button>
                      {logoUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleRemoveLogo}
                          className="text-destructive hover:text-destructive"
                        >
                          Remover
                        </Button>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dados da Oficina */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Dados da Oficina
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome da Oficina *</Label>
                  <Input
                    id="nome"
                    value={form.nome}
                    onChange={(e) => setForm(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Ex: Oficina do João"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <Input
                    id="cnpj"
                    value={form.cnpj}
                    onChange={(e) => setForm(prev => ({ ...prev, cnpj: e.target.value }))}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="endereco">Endereço</Label>
                <Input
                  id="endereco"
                  value={form.endereco}
                  onChange={(e) => setForm(prev => ({ ...prev, endereco: e.target.value }))}
                  placeholder="Rua, número, bairro, cidade - estado"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={form.telefone}
                    onChange={(e) => setForm(prev => ({ ...prev, telefone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="contato@oficina.com"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Configurações Padrão */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle>Configurações Padrão</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="prazoValidadePadrao">Prazo de Validade Padrão (dias)</Label>
                <Input
                  id="prazoValidadePadrao"
                  type="number"
                  min="1"
                  value={form.prazoValidadePadrao}
                  onChange={(e) => setForm(prev => ({ 
                    ...prev, 
                    prazoValidadePadrao: parseInt(e.target.value) || 15 
                  }))}
                />
                <p className="text-xs text-muted-foreground">
                  Será usado automaticamente em novos orçamentos
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="observacoesPadrao">Observações Padrão</Label>
                <Textarea
                  id="observacoesPadrao"
                  value={form.observacoesPadrao}
                  onChange={(e) => setForm(prev => ({ ...prev, observacoesPadrao: e.target.value }))}
                  placeholder="Ex: Condições de pagamento, garantias, observações importantes..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  Texto que aparecerá automaticamente em novos orçamentos
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Botão de Salvar */}
          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={loading}
              className="oficina-gradient text-white"
            >
              {loading ? (
                'Salvando...'
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Configurações
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
