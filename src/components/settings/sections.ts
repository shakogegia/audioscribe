import {
  AudioLinesIcon,
  BadgeInfoIcon,
  BellIcon,
  BrainCircuitIcon,
  BrainIcon,
  ChartNoAxesCombinedIcon,
  DatabaseZapIcon,
  Layers2Icon,
  LibraryBigIcon,
  MicIcon,
  NavigationIcon,
  WebhookIcon,
  type LucideIcon,
} from "lucide-react"

export type SettingsSection = {
  slug: string
  label: string
  description: string
  icon: LucideIcon
}

export const settingsGroups: { label: string; sections: SettingsSection[] }[] = [
  {
    label: "Configuration",
    sections: [
      {
        slug: "audiobookshelf",
        label: "Audiobookshelf",
        description: "Connect AudioScribe to your Audiobookshelf server.",
        icon: LibraryBigIcon,
      },
      {
        slug: "llm",
        label: "AI Providers",
        description: "Enable providers and choose the model used for chat and summaries.",
        icon: BrainCircuitIcon,
      },
      {
        slug: "transcription",
        label: "Transcription",
        description: "Configure how audiobooks are transcribed with faster-whisper.",
        icon: AudioLinesIcon,
      },
      {
        slug: "tts",
        label: "Text-to-Speech",
        description: "Pick and preview the Piper voice used to read answers aloud.",
        icon: MicIcon,
      },
      {
        slug: "pushover",
        label: "Pushover",
        description: "Get notified on your devices when a book finishes processing.",
        icon: BellIcon,
      },
      {
        slug: "cache",
        label: "Cache",
        description: "Cached audio files and transcriptions.",
        icon: DatabaseZapIcon,
      },
    ],
  },
  {
    label: "Prompts",
    sections: [
      { slug: "prompts", label: "Prompts", description: "System prompts AudioScribe sends to the model.", icon: BrainIcon },
      {
        slug: "suggestions",
        label: "Suggestions",
        description: "Quick questions offered in the book chat.",
        icon: NavigationIcon,
      },
    ],
  },
  {
    label: "iOS",
    sections: [
      {
        slug: "shortcuts",
        label: "Shortcuts",
        description: "Shortcuts for quick recaps and summaries without leaving your current app.",
        icon: Layers2Icon,
      },
      {
        slug: "endpoints",
        label: "Endpoints",
        description: "API endpoints for building your own shortcuts.",
        icon: WebhookIcon,
      },
    ],
  },
  {
    label: "Analytics",
    sections: [
      {
        slug: "stats",
        label: "Stats",
        description: "Transcription analytics and performance metrics.",
        icon: ChartNoAxesCombinedIcon,
      },
    ],
  },
  {
    label: "Other",
    sections: [{ slug: "about", label: "About", description: "What AudioScribe is and how it works.", icon: BadgeInfoIcon }],
  },
]

export const settingsSections = settingsGroups.flatMap(group => group.sections)

export const settingsHref = (slug: string) => `/settings/${slug}`
