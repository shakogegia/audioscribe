"use client"

import GradientIcon from "@/components/gradient-icon"
import { Hero } from "@/components/hero"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { AI_EFFORTS, EFFORT_LABELS, isGrokModel } from "@/ai/types/ai"
import { AppConfig } from "@/lib/config"
import axios from "axios"
import { Brain, ExternalLink, Loader2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useMount } from "react-use"
import { toast } from "sonner"
import useSWR from "swr"
import { GrokAccountCard } from "./grok-account-card"
import useLLMStore from "./store"
import { twMerge } from "tailwind-merge"
import { Separator } from "@/components/ui/separator"

type Props = {
  config: AppConfig | null
  updateConfig: (config: AppConfig) => void
}

export default function LLMSetup({ config, updateConfig }: Props) {
  const { config: llmConfig, update } = useLLMStore()

  useMount(() => {
    if (config) {
      update(config)
    }
  })

  async function save() {
    toast.loading("Saving configuration...", { id: "save-config" })
    update(llmConfig)
    await updateConfig({
      ...(config || llmConfig),
      aiProviders: llmConfig.aiProviders,
    })
    toast.success("Configuration saved", { id: "save-config" })
  }

  return (
    <div className="flex flex-col items-center gap-8 w-full min-h-full px-4 mb-10">
      <Hero
        title="AI Provider Setup"
        description={[
          "Configure AI providers for bookmark title suggestions and transcription.",
          "At least one provider is required for AI-powered features.",
        ]}
        icon={<GradientIcon icon={<Brain className="w-10 h-10 text-white" />} />}
      />

      <div className="w-full max-w-2xl">
        <AiCard
          title="Gemini"
          description="Requires a Google AI API key (free or paid tier)."
          className="rounded-b-none border-b-0"
          enabled={llmConfig.aiProviders.google.enabled}
          onCheckedChange={enabled =>
            update({
              ...llmConfig,
              aiProviders: { ...llmConfig.aiProviders, google: { ...llmConfig.aiProviders.google, enabled } },
            })
          }
          fields={[
            {
              label: "API Key",
              hidden: true,
              placeholder: "Enter API Key",
              value: llmConfig.aiProviders.google.apiKey || "",
              onChange: apiKey => {
                update({
                  ...llmConfig,
                  aiProviders: {
                    ...llmConfig.aiProviders,
                    google: { ...llmConfig.aiProviders.google, apiKey },
                  },
                })
              },
              help: { href: "https://aistudio.google.com/apikey", text: "Get API Key" },
            },
          ]}
        />

        <Separator />

        <AiCard
          title="Grok"
          description="Requires an xAI API key. Usage is billed by xAI per token."
          className="rounded-none border-y-0"
          enabled={llmConfig.aiProviders.xai.enabled}
          onCheckedChange={enabled =>
            update({
              ...llmConfig,
              aiProviders: { ...llmConfig.aiProviders, xai: { ...llmConfig.aiProviders.xai, enabled } },
            })
          }
          fields={[
            {
              label: "API Key",
              hidden: true,
              placeholder: "xai-...",
              value: llmConfig.aiProviders.xai.apiKey || "",
              onChange: apiKey => {
                update({
                  ...llmConfig,
                  aiProviders: {
                    ...llmConfig.aiProviders,
                    xai: { ...llmConfig.aiProviders.xai, apiKey },
                  },
                })
              },
              help: { href: "https://console.x.ai", text: "Get API Key" },
            },
          ]}
        />

        <Separator />

        <GrokAccountCard
          className="rounded-none border-y-0"
          enabled={llmConfig.aiProviders.grokAccount.enabled}
          onCheckedChange={enabled =>
            update({
              ...llmConfig,
              aiProviders: { ...llmConfig.aiProviders, grokAccount: { enabled } },
            })
          }
        />

        <Separator />

        <AiCard
          title="Ollama"
          description="Free and private access to local LLMs when you self-host Ollama. Be aware that small models may not produce usable results."
          className="rounded-t-none border-t-0"
          enabled={llmConfig.aiProviders.ollama.enabled}
          onCheckedChange={enabled =>
            update({
              ...llmConfig,
              aiProviders: { ...llmConfig.aiProviders, ollama: { ...llmConfig.aiProviders.ollama, enabled } },
            })
          }
          fields={[
            {
              label: "Base URL",
              placeholder: "http://localhost:11434",
              value: llmConfig.aiProviders.ollama.baseUrl || "",
              onChange: baseUrl => {
                update({
                  ...llmConfig,
                  aiProviders: {
                    ...llmConfig.aiProviders,
                    ollama: { ...llmConfig.aiProviders.ollama, baseUrl },
                  },
                })
              },
            },
          ]}
        />
      </div>

      <DefaultModelCard />

      <div className="w-full max-w-2xl space-y-6">
        <Button className="w-full" onClick={save}>
          Save Configuration
        </Button>
      </div>
    </div>
  )
}

const DEFAULT_EFFORT = "default"

type ModelGroup = {
  provider: string
  models: { name: string; value: string }[]
}

function DefaultModelCard() {
  const { data: models, isLoading: isLoadingModels } = useSWR<ModelGroup[]>("/api/llm", {
    revalidateOnFocus: false,
  })
  const { data: settings } = useSWR<Record<string, string>>("/api/settings", {
    revalidateOnFocus: false,
  })

  const [selectedModel, setSelectedModel] = useState("")
  const [selectedEffort, setSelectedEffort] = useState(DEFAULT_EFFORT)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (settings?.["ai.model"]) {
      setSelectedModel(settings["ai.model"])
    }
    setSelectedEffort(settings?.["ai.effort"] || DEFAULT_EFFORT)
  }, [settings])

  async function saveDefaultEffort(effort: string) {
    setSelectedEffort(effort)
    try {
      await axios.put("/api/settings", { "ai.effort": effort === DEFAULT_EFFORT ? "" : effort })
      toast.success("Default effort saved")
    } catch {
      toast.error("Failed to save default effort")
    }
  }

  async function saveDefaultModel(model: string) {
    setSelectedModel(model)
    setIsSaving(true)
    try {
      await axios.put("/api/settings", { "ai.model": model })
      toast.success("Default model saved")
    } catch {
      toast.error("Failed to save default model")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Default Model</CardTitle>
        <CardDescription>
          Used for chat, summaries, bookmarks, and iOS shortcuts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-2">
          <Label>Model</Label>
          {isLoadingModels ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading models...
            </div>
          ) : (
            <Select value={selectedModel} onValueChange={saveDefaultModel}>
              <SelectTrigger>
                <SelectValue placeholder="Select a model" />
              </SelectTrigger>
              <SelectContent>
                {models?.map(group => (
                  <SelectGroup key={group.provider}>
                    <SelectLabel>{group.provider}</SelectLabel>
                    {group.models.map(model => (
                      <SelectItem key={model.value} value={model.value}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {isGrokModel(selectedModel) && (
          <div className="grid gap-2 mt-4">
            <Label>Reasoning effort</Label>
            <Select value={selectedEffort} onValueChange={saveDefaultEffort}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={DEFAULT_EFFORT}>Model default</SelectItem>
                  {AI_EFFORTS.map(effort => (
                    <SelectItem key={effort} value={effort}>
                      {EFFORT_LABELS[effort]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

type AiCardProps = {
  title: string
  description: string
  enabled: boolean
  onCheckedChange: (enabled: boolean) => void
  fields: {
    label: string
    value: string
    hidden?: boolean
    onChange: (value: string) => void
    help?: { href: string; text: string }
    placeholder?: string
  }[]
  className?: string
}
function AiCard({ title, description, enabled, onCheckedChange, fields, className }: AiCardProps) {
  return (
    <Card className={twMerge("w-full", className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
        <CardAction>
          <Switch checked={enabled} onCheckedChange={onCheckedChange} />
        </CardAction>
      </CardHeader>
      <CardContent>
        {fields.map(field => (
          <div className="grid gap-2" key={field.label}>
            <div className="flex items-center">
              <Label htmlFor="openai-api-key">{field.label}</Label>
              {field.help && (
                <a
                  href={field.help.href}
                  target="_blank"
                  className="ml-auto inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
                >
                  {field.help.text} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <Input
              id="openai-api-key"
              type={field.hidden ? "password" : "text"}
              placeholder={field.placeholder}
              defaultValue={field.value || ""}
              onChange={e => field.onChange(e.target.value)}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
