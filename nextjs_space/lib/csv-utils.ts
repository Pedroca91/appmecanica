// Utilitário para geração de CSV com suporte a caracteres especiais (UTF-8 BOM)

export function generateCSV(headers: string[], rows: string[][]): string {
  const BOM = '\uFEFF' // UTF-8 BOM para Excel reconhecer acentos
  
  const escapeField = (field: string | null | undefined): string => {
    const value = field?.toString() ?? ''
    // Se contém vírgula, aspas ou quebra de linha, envolver em aspas
    if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
      return `"${value.replace(/"/g, '""')}"`
    }
    return value
  }

  const headerLine = headers.map(escapeField).join(',')
  const dataLines = rows.map(row => row.map(escapeField).join(','))
  
  return BOM + [headerLine, ...dataLines].join('\r\n')
}

export function formatDateBR(date: Date | string | null | undefined): string {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}

export function formatCurrency(value: any): string {
  if (value === null || value === undefined) return 'R$ 0,00'
  const num = typeof value === 'object' && value.toNumber ? value.toNumber() : (typeof value === 'string' ? parseFloat(value) : Number(value))
  if (isNaN(num)) return 'R$ 0,00'
  return `R$ ${num.toFixed(2).replace('.', ',')}`
}

export function formatStatus(status: string): string {
  const map: Record<string, string> = {
    'PENDENTE': 'Pendente',
    'ENVIADO': 'Enviado',
    'APROVADO': 'Aprovado',
    'REPROVADO': 'Reprovado',
    'CANCELADO': 'Cancelado',
    'REJEITADO': 'Rejeitado',
  }
  return map[status] || status
}
