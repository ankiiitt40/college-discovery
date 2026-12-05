import 'server-only';
export { createRequestAuthClient, getPrivilegedServerSupabase, isSupabaseConfigured } from '@backend/lib/supabase/serverClient';
export { 
  verifyUserRole, 
  canAccessAdmin, 
  canManageAdministrators, 
  canRevokeAdmin, 
  canPromoteToAdmin, 
  logPlatformAudit 
} from '@backend/services/authService';
export type { UserRole, AuthUserProfile } from '@backend/services/authService';
