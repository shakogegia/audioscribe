"use client"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import axios from "axios"
import { ExternalLink, Loader2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import useSWR from "swr"

type LoginState =
  | { status: "idle" }
  | { status: "pending"; url: string; code: string; startedAt: number }
  | { status: "error"; message: string }

type GrokAccountStatus =
  | { installed: false; login: LoginState }
  | { installed: true; signedIn: boolean; models: { name: string }[]; login: LoginState }

type Props = {
  enabled: boolean
  onCheckedChange: (enabled: boolean) => void
  className?: string
}

export function GrokAccountCard({ enabled, onCheckedChange, className }: Props) {
  const [isStarting, setIsStarting] = useState(false)
  const { data, mutate, isLoading } = useSWR<GrokAccountStatus>(enabled ? "/api/llm/grok-account" : null, {
    revalidateOnFocus: false,
    // Poll while a device-code sign-in waits for approval in the browser.
    refreshInterval: latest => (latest?.login.status === "pending" ? 3000 : 0),
  })

  const signedIn = data?.installed && data.signedIn
  const pending = data?.login.status === "pending" ? data.login : null

  const wasPending = useRef(false)
  useEffect(() => {
    if (wasPending.current && signedIn) toast.success("Signed in to Grok")
    wasPending.current = Boolean(pending)
  }, [pending, signedIn])

  async function signIn() {
    setIsStarting(true)
    try {
      await axios.post("/api/llm/grok-account", { action: "login" })
    } catch {
      toast.error("Couldn't start the Grok sign-in")
    } finally {
      await mutate()
      setIsStarting(false)
    }
  }

  async function signOut() {
    await axios.post("/api/llm/grok-account", { action: "logout" })
    await mutate()
  }

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader>
        <CardTitle>Grok (account)</CardTitle>
        <CardDescription>
          Uses the Grok account you sign in with (free or SuperGrok) through the official Grok CLI, so there is no
          API key or per-token bill. The free tier is rate-limited, so background work like chapter summaries runs
          one request at a time.
        </CardDescription>
        <CardAction>
          <Switch checked={enabled} onCheckedChange={onCheckedChange} />
        </CardAction>
      </CardHeader>

      {enabled && (
        <CardContent className="flex flex-col gap-3">
          {isLoading || !data ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="animate-spin" /> Checking Grok CLI...
            </div>
          ) : !data.installed ? (
            <Alert>
              <AlertTitle>Grok CLI not found</AlertTitle>
              <AlertDescription>
                Install it on the machine running AudioScribe with{" "}
                <code>curl -fsSL https://x.ai/cli/install.sh | bash</code>, or set <code>GROK_BIN</code> to its path.
                The Docker image already includes it.
              </AlertDescription>
            </Alert>
          ) : signedIn ? (
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Signed in</Badge>
              <span className="truncate text-sm text-muted-foreground">
                {data.models.map(model => model.name).join(", ")}
              </span>
              <Button variant="ghost" size="sm" className="ml-auto" onClick={signOut}>
                Sign out
              </Button>
            </div>
          ) : pending ? (
            <Alert>
              <AlertTitle>Approve the sign-in</AlertTitle>
              <AlertDescription className="flex flex-col gap-2">
                <span>
                  Open the link and confirm the code <code className="font-semibold">{pending.code}</code>. This page
                  updates once you approve.
                </span>
                <Button asChild variant="outline" size="sm" className="w-fit">
                  <a href={pending.url} target="_blank" rel="noreferrer">
                    Open grok.com sign-in <ExternalLink data-icon="inline-end" />
                  </a>
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex flex-col gap-2">
              {data.login.status === "error" && (
                <p className="text-sm text-destructive">{data.login.message}</p>
              )}
              <Button variant="outline" className="w-fit" onClick={signIn} disabled={isStarting}>
                {isStarting && <Loader2 className="animate-spin" data-icon="inline-start" />}
                Sign in with Grok
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
