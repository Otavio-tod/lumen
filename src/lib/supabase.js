import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_KEY

// Se o .env ainda não foi preenchido, o app mostra uma tela explicando em vez de quebrar
export const supabaseConfigurado = Boolean(url && chave && !url.includes('SEU-PROJETO'))

export const supabase = supabaseConfigurado ? createClient(url, chave) : null
