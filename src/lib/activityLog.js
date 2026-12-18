import { supabase } from './supabase.js'

export async function logActivity({ profile, action, targetType, targetId, targetName, detail }) {
  if (!profile) return
  try {
    // Identitas admin ditentukan server-side (auth.uid + profiles) oleh RPC.
    const { error } = await supabase.rpc('log_activity', {
      p_action: action,
      p_target_type: targetType,
      p_target_id: targetId || null,
      p_target_name: targetName || null,
      p_detail: detail || null
    })
    if (error) throw error
  } catch (err) {
    console.warn('Gagal mencatat log aktivitas:', err?.message)
  }
}
