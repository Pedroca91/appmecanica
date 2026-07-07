import { Session } from "next-auth"

/**
 * Multi-tenant helper functions.
 * Provides consistent tenant filtering across all API routes.
 */

export function isSuperAdmin(session: Session | null): boolean {
  return (session?.user as any)?.role === 'super_admin'
}

export function getOficinaId(session: Session | null): string | null {
  return (session?.user as any)?.oficinaId || null
}

/**
 * Returns a Prisma where clause for tenant-scoped queries.
 * Super admins see all data. Regular users see only their oficina's data.
 * Falls back to userId if no oficinaId is set (backward compat).
 */
export function tenantWhere(session: Session | null): Record<string, any> {
  if (isSuperAdmin(session)) return {}
  
  const oficinaId = getOficinaId(session)
  if (oficinaId) {
    return { oficinaId }
  }
  
  // Fallback: filter by userId (for users not yet migrated)
  const userId = (session?.user as any)?.id
  return userId ? { userId } : {}
}

/**
 * Returns data to include when creating records (oficinaId + userId).
 */
export function tenantCreateData(session: Session | null): { userId: string; oficinaId?: string } {
  const userId = (session?.user as any)?.id
  const oficinaId = getOficinaId(session)
  
  const data: any = { userId }
  if (oficinaId) data.oficinaId = oficinaId
  return data
}

/**
 * Checks if a user has permission to access a specific oficina's data.
 */
export function canAccessOficina(session: Session | null, targetOficinaId: string | null): boolean {
  if (isSuperAdmin(session)) return true
  if (!targetOficinaId) return true // No oficina restriction
  return getOficinaId(session) === targetOficinaId
}
