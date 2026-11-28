import { ConversationProvider } from './state/store'
import { AppShell } from './components/shell/AppShell'

export default function App() {
  return (
    <ConversationProvider>
      <AppShell />
    </ConversationProvider>
  )
}
