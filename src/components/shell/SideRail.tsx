import { Avatar, FigmaIcon } from '../ui/FigmaIcon'
import { IconButton } from '../ui/IconButton'
import { useConversation } from '../../state/store'

/** 52px icon rail from Reference A ("Navigation - App navigation", 179:601). */
export function SideRail({ inert }: { inert?: boolean }) {
  const { actions } = useConversation()
  return (
    <nav aria-label="App navigation" inert={inert} className="hidden w-[52px] shrink-0 flex-col items-center border-r border-line bg-rail pt-2 pb-2 sm:flex">
      <ul className="flex flex-1 flex-col items-center gap-4">
        <li>
          <IconButton label="Home — start a new chat (restarts the demo)" onClick={actions.reset} className="bg-hover text-ink">
            <FigmaIcon name="home" />
          </IconButton>
        </li>
        <li>
          <IconButton label="Library" inert>
            <FigmaIcon name="library" />
          </IconButton>
        </li>
        <li>
          <IconButton label="Tasks" inert>
            <FigmaIcon name="tasks" />
          </IconButton>
        </li>
        <li>
          <IconButton label="Mentions" inert>
            <FigmaIcon name="mentions" />
          </IconButton>
        </li>
        <li>
          <IconButton label="More" inert>
            <FigmaIcon name="more" />
          </IconButton>
        </li>
        <li aria-hidden="true" className="h-px w-6 bg-line" />
        <li>
          <IconButton label="Apps" inert>
            <FigmaIcon name="apps" />
          </IconButton>
        </li>
      </ul>
      <IconButton label="Open profile menu" inert className="rounded-[10px]">
        <Avatar />
      </IconButton>
    </nav>
  )
}
