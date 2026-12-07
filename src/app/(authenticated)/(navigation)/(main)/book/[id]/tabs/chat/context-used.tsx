"use client"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { type ChatContextInfo, formatTimestamp } from "@/lib/chat-context-types"
import { ChevronDownIcon, ScanTextIcon } from "lucide-react"

type ContextUsedProps = {
  context: ChatContextInfo
  play?: (time: number) => void
}

/** What the model was given for an answer: the transcript window, earlier chapter summaries and matched passages. */
export function ContextUsed({ context, play }: ContextUsedProps) {
  const { window, summaries, passages } = context
  const parts = [
    `${formatTimestamp(window.start)}–${formatTimestamp(window.end)}`,
    summaries.length > 0 && `${summaries.length} chapter ${summaries.length === 1 ? "summary" : "summaries"}`,
    passages.length > 0 && `${passages.length} earlier ${passages.length === 1 ? "passage" : "passages"}`,
  ].filter(Boolean)

  return (
    <Collapsible className="not-prose mb-2 text-xs text-muted-foreground">
      <CollapsibleTrigger className="group flex items-center gap-1.5 hover:text-foreground">
        <ScanTextIcon className="size-3.5" />
        <span>Context: {parts.join(" · ")}</span>
        <ChevronDownIcon className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 grid gap-2 border-l pl-3">
        <div>
          <span className="font-medium text-foreground">
            {window.custom ? "Selected transcript" : `Recent transcript${context.chapter ? ` · ${context.chapter}` : ""}`}
          </span>{" "}
          <TimeButton time={window.start} play={play} />–<TimeButton time={window.end} play={play} />
        </div>
        {summaries.length > 0 && (
          <div>
            <span className="font-medium text-foreground">Summaries of earlier chapters:</span> {summaries.join(", ")}
          </div>
        )}
        {passages.length > 0 && (
          <div className="grid gap-1">
            <span className="font-medium text-foreground">Earlier passages matching the question</span>
            {passages.map(passage => (
              <div key={passage.start} className="flex gap-2">
                <TimeButton time={passage.start} play={play} />
                <span className="line-clamp-2">{passage.preview}</span>
              </div>
            ))}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

/** A timestamp that seeks the player there. */
export function TimeButton({
  time,
  play,
  children,
}: {
  time: number
  play?: (time: number) => void
  children?: React.ReactNode
}) {
  const text = children ?? formatTimestamp(time)
  if (!play) return <span className="font-mono">{text}</span>
  return (
    <button
      type="button"
      onClick={() => play(time)}
      title={`Play from ${formatTimestamp(time)}`}
      className="inline-flex items-center rounded bg-muted px-1 font-mono text-[0.85em] text-foreground hover:bg-primary hover:text-primary-foreground"
    >
      {text}
    </button>
  )
}
