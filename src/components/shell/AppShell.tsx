import { useConversation } from '../../state/store'
import { useNarrowLayout } from '../../lib/hooks'
import { SideRail } from './SideRail'
import { HeaderBar } from './HeaderBar'
import { MainColumn } from './MainColumn'
import { ContextPanel } from '../context/ContextPanel'

/**
 * Layout from Reference A: 52px rail on #f9f9f9, then a #fcfcfc canvas with a 16px left radius
 * and soft shadow. The B3 side chat sits inside the canvas, to the right of the conversation.
 */
export function AppShell() {
  const { state } = useConversation()
  const narrow = useNarrowLayout()
  const modalPanel = narrow && state.context.open

  return (
    <div className="flex h-dvh overflow-hidden bg-rail">
      <SideRail inert={modalPanel} />
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas shadow-canvas sm:rounded-l-[16px]">
        <HeaderBar inert={modalPanel} />
        <div className="flex min-h-0 flex-1">
          <MainColumn inert={modalPanel} />
          {state.context.open && <ContextPanel modal={narrow} />}
        </div>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {state.announcement}
      </div>
    </div>
  )
}
