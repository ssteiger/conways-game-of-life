import { AppLayout, type NavUserUser } from '@conways-game-of-life/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Outlet, createFileRoute, useLocation } from '@tanstack/react-router'
import {
  ActivityIcon,
  ArrowLeftRightIcon,
  BookOpenIcon,
  ClipboardListIcon,
  DatabaseIcon,
  FlaskConicalIcon,
  FolderHeartIcon,
  Grid3x3Icon,
  SettingsIcon,
  TrophyIcon,
} from 'lucide-react'
import * as React from 'react'
import { toast } from 'sonner'

import { AssistantBar } from '~/lib/assistant/AssistantBar'
import { AssistantProvider } from '~/lib/assistant/AssistantProvider'
import { logoutFn } from '~/lib/auth/server'
import { GlobalSearch } from '~/lib/components/GlobalSearch'
import { applySimulatorSettings } from '~/lib/life/simulatorSettings'
import { usePreferencesSync } from '~/lib/preferences'

const NAV = [
  { title: 'Simulator', url: '/simulator', icon: Grid3x3Icon, matchPrefix: true },
  { title: 'Pattern library', url: '/library', icon: BookOpenIcon, matchPrefix: true },
  { title: 'My patterns', url: '/my-patterns', icon: FolderHeartIcon, matchPrefix: true },
  {
    title: 'Import and export',
    url: '/import-export',
    icon: ArrowLeftRightIcon,
    matchPrefix: true,
  },
  { title: 'Analysis', url: '/analysis', icon: ActivityIcon, matchPrefix: true },
  { title: 'Rule lab', url: '/rule-lab', icon: FlaskConicalIcon, matchPrefix: true },
  { title: 'Challenges', url: '/challenges', icon: TrophyIcon, matchPrefix: true },
  { title: 'Activity logs', url: '/activity-logs', icon: ClipboardListIcon, matchPrefix: true },
]

const NAV_SECONDARY = [{ title: 'Settings', url: '/settings', icon: SettingsIcon }]

function headerTitle(pathname: string): string {
  const page = NAV.find((n) => pathname === n.url || pathname.startsWith(`${n.url}/`))
  if (page) return page.title
  if (pathname.startsWith('/settings')) return 'Settings'
  return 'Home'
}

const Layout = () => {
  const { user } = Route.useRouteContext()
  const queryClient = useQueryClient()
  const location = useLocation()
  usePreferencesSync()
  React.useEffect(() => applySimulatorSettings(), [])

  const logOutMutation = useMutation({
    mutationFn: logoutFn,
    onSuccess: async () => {
      toast.success('Logout successful')
      await queryClient.invalidateQueries({ queryKey: ['user'] })
    },
    onError: (error) => {
      toast.error(`Logout failed: ${error.message}`)
    },
  })

  const sidebarUser: NavUserUser | undefined = user
    ? {
        name: user.email ?? 'Account',
        email: user.email ?? '',
        initials: (user.email ?? 'U').slice(0, 2).toUpperCase(),
      }
    : undefined

  return (
    <AssistantProvider>
      <AppLayout
        headerProps={{
          title: headerTitle(location.pathname),
          center: (
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <GlobalSearch />
              </div>
              <AssistantBar />
            </div>
          ),
        }}
        sidebarProps={{
          user: sidebarUser,
          onLogout: () => logOutMutation.mutate(undefined),
          navMain: NAV,
          documents: [],
          navSecondary: NAV_SECONDARY,
          userMenuItems: [
            {
              label: 'Local DB',
              icon: DatabaseIcon,
              href: 'http://127.0.0.1:54623/project/default',
              external: true,
            },
          ],
        }}
      >
        <Outlet />
      </AppLayout>
    </AssistantProvider>
  )
}

export const Route = createFileRoute('/_authenticated/_app')({
  component: Layout,
})
