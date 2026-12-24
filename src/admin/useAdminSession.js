import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Tells a page who is logged in. status is one of:
// 'loading', 'signedOut', 'notAdmin', 'admin' or 'error'
export function useAdminSession() {
  const [session, setSession] = useState(undefined)
  const [check, setCheck] = useState(null)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return
    let ignore = false

    async function checkAdmin() {
      const { data, error } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle()
      if (ignore) return
      if (error) setCheck({ userId, status: 'error' })
      else setCheck({ userId, status: data ? 'admin' : 'notAdmin' })
    }

    checkAdmin()
    return () => {
      ignore = true
    }
  }, [userId])

  let status = 'loading'
  if (session === null) status = 'signedOut'
  else if (userId && check?.userId === userId) status = check.status

  return { status, email: session?.user.email }
}
