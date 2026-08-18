import { useState } from 'react'
import { cn } from '../../lib/cn'
import { Sidebar } from './Sidebar'
import { Header } from './Header'

/**
 * AppShell — the frame every page renders inside.
 *
 *   AppShell
 *   ├── Sidebar   fixed 240px rail (drawer below lg)
 *   ├── Header    sticky 64px top bar
 *   └── <main>    scrolling page content, max-w-[1440px] gutter
 */
export function AppShell({ headerAction, children, contentClassName }) {
  const [navOpen, setNavOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-background text-on-background">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />

      {/* min-w-0: without it this flex item cannot shrink below the header's
          min-content width, which pushes the whole page wider than the
          viewport on narrow screens. */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden lg:ml-sidebar">
        <Header action={headerAction} onMenuClick={() => setNavOpen(true)} />

        <main className="flex-1 overflow-y-auto">
          <div className={cn('mx-auto w-full max-w-[1440px] p-4 lg:p-lg', contentClassName)}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

export default AppShell
