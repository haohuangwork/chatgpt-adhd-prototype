import { RotateCcw } from 'lucide-react'
import { FigmaIcon } from '../ui/FigmaIcon'
import { IconButton } from '../ui/IconButton'
import { SegmentedControl } from '../ui/SegmentedControl'
import { useConversation } from '../../state/store'

/** 52px header from Reference A ("Header", 179:379): centred Chat / Work control, temporary chat at right. */
export function HeaderBar({ inert }: { inert?: boolean }) {
  const { state, actions } = useConversation()
  return (
    <header inert={inert} className="relative flex h-[52px] shrink-0 items-center justify-center px-2">
      <h1 className="sr-only">ChatGPT — research paper demo (prototype)</h1>
      <SegmentedControl
        legend="Mode"
        value="chat"
        onChange={() => {}}
        options={[
          { value: 'chat', label: 'Chat' },
          { value: 'work', label: 'Work', disabled: true, hint: 'Work mode is not part of this prototype' },
        ]}
        className="[&_label]:w-[104px] sm:[&_label]:w-[111px]"
      />
      <div className="absolute right-2 flex items-center gap-1">
        {state.started && (
          <IconButton label="Restart demo" onClick={actions.reset} className="sm:hidden">
            <RotateCcw className="size-[18px]" aria-hidden="true" />
          </IconButton>
        )}
        <IconButton label="Temporary chat" inert>
          <FigmaIcon name="temporaryChat" />
        </IconButton>
      </div>
    </header>
  )
}
