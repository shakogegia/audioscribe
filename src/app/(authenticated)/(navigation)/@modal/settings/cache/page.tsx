"use client"
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import axios from "axios"
import { InfoIcon, Loader2 } from "lucide-react"
import { toast } from "sonner"
import useSWR from "swr"

export default function CachePage() {
  const { isLoading, data: { humanReadableSize } = {}, mutate } = useSWR("/api/cache/size")

  async function purgeCache() {
    toast.loading("Purging cache...", { id: "purge-cache" })
    await axios.delete("/api/cache/purge")
    await mutate()
    toast.success("Cache purged", { id: "purge-cache" })
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Cache</CardTitle>
          <CardDescription>
            Size: {isLoading ? <Loader2 className="w-4 h-4 animate-spin inline-block" /> : humanReadableSize || "0 MB"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Alert variant="destructive">
            <InfoIcon />
            <AlertTitle>Heads up!</AlertTitle>
            <AlertDescription>
              Clearing cache will remove all files, including audiofiles and transcriptions.
              <br />
              It will keep configuration for Audiobookshelf and AI providers.
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="flex-col gap-2">
          <ConfirmDialog
            title="Purge Cache"
            description="Are you sure you want to purge the cache? This action cannot be undone."
            onConfirm={purgeCache}
          >
            <Button className="w-full">Purge Cache</Button>
          </ConfirmDialog>
        </CardFooter>
      </Card>
    </div>
  )
}
