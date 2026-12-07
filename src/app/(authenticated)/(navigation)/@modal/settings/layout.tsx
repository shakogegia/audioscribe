import { SettingsDialog } from "@/components/settings/settings-dialog"

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <SettingsDialog>{children}</SettingsDialog>
}
