'use client'

import { useRouter } from 'next/navigation'
import { LogOutIcon } from 'lucide-react'

import { createClient } from '@/lib/supabase/client'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

export function LogoutMenuItem() {
  const router = useRouter()

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <DropdownMenuItem onClick={logout}>
      <LogOutIcon />
      Log out
    </DropdownMenuItem>
  )
}
