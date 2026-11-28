import home from '../../assets/figma/home.svg'
import library from '../../assets/figma/library.svg'
import tasks from '../../assets/figma/tasks.svg'
import mentions from '../../assets/figma/mentions.svg'
import more from '../../assets/figma/more.svg'
import apps from '../../assets/figma/apps.svg'
import plus from '../../assets/figma/plus.svg'
import dictate from '../../assets/figma/dictate.svg'
import voice from '../../assets/figma/voice.svg'
import temporaryChat from '../../assets/figma/temporary-chat.svg'
import avatar from '../../assets/figma/avatar.png'

/**
 * Icons exported from Reference A (ChatGPT_now_initialState, node 179:371).
 * Rendered as decorative images inside labelled controls.
 */
const ICONS = { home, library, tasks, mentions, more, apps, plus, dictate, voice, temporaryChat } as const
export type FigmaIconName = keyof typeof ICONS

export function FigmaIcon({ name, className }: { name: FigmaIconName; className?: string }) {
  return <img src={ICONS[name]} alt="" aria-hidden="true" width={20} height={20} className={className ?? 'size-5 shrink-0'} draggable={false} />
}

export function Avatar() {
  return <img src={avatar} alt="" aria-hidden="true" className="size-6 rounded-full object-cover" draggable={false} />
}
