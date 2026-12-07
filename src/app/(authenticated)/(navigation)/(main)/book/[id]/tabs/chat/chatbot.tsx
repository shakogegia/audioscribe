"use client"

import { Action, Actions } from "@/components/ai-elements/actions"
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Loader } from "@/components/ai-elements/loader"
import { Message, MessageContent } from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  type PromptInputMessage,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input"
import { Response } from "@/components/ai-elements/response"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { ChatContextDialog } from "@/components/dialogs/chat-context-dialog"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { SelectGroup, SelectLabel } from "@/components/ui/select"
import { AI_EFFORTS, EFFORT_LABELS, isGrokModel } from "@/ai/types/ai"
import { useLLMModels } from "@/hooks/use-llm-models"
import { useLocalStorage } from "react-use"
import { usePlayerStore } from "@/stores/player"
import { SearchResult } from "@/types/api"
import {
  type ChatMessageMetadata,
  type CustomChatContext,
  formatTimestamp,
  parseTimestamp,
  TIMESTAMP_PATTERN,
} from "@/lib/chat-context-types"
import { useChat } from "@ai-sdk/react"
import type { UIMessage } from "ai"
import {
  AlertCircleIcon,
  CaptionsIcon,
  CopyIcon,
  Loader2Icon,
  MessageSquarePlusIcon,
  RefreshCcwIcon,
  Volume2Icon,
  StopCircleIcon,
  XIcon,
} from "lucide-react"
import { Fragment, type ComponentProps, useEffect, useMemo, useRef, useState } from "react"
import { ContextUsed, TimeButton } from "./context-used"
import { useSuggestions } from "./suggestions"

type ChatMessage = UIMessage<ChatMessageMetadata>

type ChatBotDemoProps = {
  bookId: string
  book: SearchResult
  play?: (time?: number) => void
}

type RequestBody = {
  bookId: string
  model?: string
  effort?: string
  time?: number
  custom?: CustomChatContext | null
}

/** A timestamp a model wrapped in backticks, `1:02:03` or `[1:02:03]`, which would render as inert inline code. */
const CODE_TIMESTAMP_PATTERN = /`\[?((?:\d{1,2}:)?\d{1,2}:\d{2})\]?`/g

/** Turns `[1:02:03]` citations into `#t=3723` links, which the Response renders as seek buttons. */
function linkTimestamps(text: string) {
  return text
    .replace(CODE_TIMESTAMP_PATTERN, (_, time: string) => `[${time}](#t=${parseTimestamp(time)})`)
    .replace(TIMESTAMP_PATTERN, (match, time: string, offset: number, whole: string) =>
      whole[offset + match.length] === "(" ? match : `[${time}](#t=${parseTimestamp(time)})`
    )
}

/** Text the user can see yet: until then, a reasoning model is still thinking (or the CLI starting). */
function hasVisibleText(message: ChatMessage | undefined) {
  return !!message?.parts.some(part => part.type === "text" && part.text.trim())
}

const ChatBotDemo = ({ bookId, book, play }: ChatBotDemoProps) => {
  const suggestions = useSuggestions()

  const [input, setInput] = useState("")
  const storageKey = `chat:${bookId}`
  const { messages, setMessages, sendMessage, status, regenerate, stop, error } = useChat<ChatMessage>({ id: storageKey })
  const clearHistory = useChatHistory(storageKey, messages, setMessages, status)
  const currentTime = usePlayerStore(state => state.currentTime)
  const { models, model, setModel, isLoading: isLoadingModels } = useLLMModels()
  // "default" = use the effort saved in settings
  const [effort = "default", setEffort] = useLocalStorage("selected-effort", "default")
  const supportsEffort = !!model && isGrokModel(model)

  const [context, setContext] = useState<CustomChatContext | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoadingTTS, setIsLoadingTTS] = useState(false)
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null)

  async function speak(text: string) {
    if (isSpeaking) {
      ttsAudioRef.current?.pause()
      ttsAudioRef.current = null
      setIsSpeaking(false)
      return
    }

    setIsLoadingTTS(true)
    try {
      // Strip markdown syntax for clean TTS output
      const plainText = text
        .replace(/#{1,6}\s+/g, "")        // headings
        .replace(/\*\*(.+?)\*\*/g, "$1")  // bold
        .replace(/\*(.+?)\*/g, "$1")      // italic
        .replace(/__(.+?)__/g, "$1")       // bold alt
        .replace(/_(.+?)_/g, "$1")         // italic alt
        .replace(/~~(.+?)~~/g, "$1")       // strikethrough
        .replace(/`{1,3}[^`]*`{1,3}/g, "") // inline/block code
        .replace(/\[(.+?)\]\(.+?\)/g, "$1") // links
        .replace(/^[-*+]\s+/gm, "")        // unordered list markers
        .replace(/^\d+\.\s+/gm, "")        // ordered list markers
        .replace(/^>\s+/gm, "")            // blockquotes
        .replace(/---+/g, "")              // horizontal rules
        .replace(/\n{2,}/g, ". ")          // paragraph breaks to pauses
        .replace(/\n/g, " ")              // remaining newlines
        .trim()

      const response = await fetch("/api/tts/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: plainText }),
      })

      if (!response.ok) throw new Error("TTS failed")

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      ttsAudioRef.current = audio

      audio.onended = () => {
        setIsSpeaking(false)
        URL.revokeObjectURL(url)
        ttsAudioRef.current = null
      }

      setIsSpeaking(true)
      await audio.play()
    } catch {
      setIsSpeaking(false)
    } finally {
      setIsLoadingTTS(false)
    }
  }
  function requestBody(): RequestBody {
    return {
      bookId,
      model,
      effort: supportsEffort && effort !== "default" ? effort : undefined,
      time: currentTime,
      custom: context,
    }
  }

  function handleSubmit(message: PromptInputMessage) {
    if (!message.text) return

    sendMessage({ text: message.text }, { body: requestBody() })
    setInput("")
  }

  function onSuggestionClick(suggestion: string) {
    sendMessage({ text: suggestion }, { body: requestBody() })
  }

  function newChat() {
    stop()
    setMessages([])
    clearHistory()
  }

  const responseComponents = useMemo(
    () => ({
      a: ({ href, children }: ComponentProps<"a">) => {
        if (href?.startsWith("#t=")) {
          return (
            <TimeButton time={Number(href.slice(3))} play={play}>
              {children}
            </TimeButton>
          )
        }
        return (
          <a href={href} target="_blank" rel="noreferrer" className="font-medium text-primary underline">
            {children}
          </a>
        )
      },
    }),
    [play]
  )
  const lastMessageId = messages.at(-1)?.id

  return (
    <div className="max-w-4xl mx-auto relative size-full h-screen border rounded-xl max-h-[500px] p-2">
      <div className="flex flex-col h-full">
        {/* Conversation */}
        <Conversation className="h-full">
          <ConversationContent>
            {messages.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Ask about what you just heard. Answers only use the book up to your listening position, and timestamps
                in them jump the player there.
              </p>
            )}
            {messages.map(message => (
              <div key={message.id}>
                {message.role === "assistant" && message.metadata?.context && (
                  <ContextUsed context={message.metadata.context} play={play} />
                )}
                {message.parts.map((part, i) => {
                  switch (part.type) {
                    case "text":
                      return (
                        <Fragment key={`${message.id}-${i}`}>
                          <Message from={message.role}>
                            <MessageContent variant="flat">
                              {message.role === "assistant" ? (
                                <Response components={responseComponents}>{linkTimestamps(part.text)}</Response>
                              ) : (
                                <Response>{part.text}</Response>
                              )}
                            </MessageContent>
                          </Message>
                          {message.role === "assistant" && message.id === lastMessageId && status === "ready" && (
                            <Actions className="mt-2">
                              <Action onClick={() => regenerate({ body: requestBody() })} label="Retry">
                                <RefreshCcwIcon className="size-3" />
                              </Action>
                              <Action onClick={() => navigator.clipboard.writeText(part.text)} label="Copy">
                                <CopyIcon className="size-3" />
                              </Action>
                              <Action
                                onClick={() => speak(part.text)}
                                label={isLoadingTTS ? "Loading..." : isSpeaking ? "Stop" : "Speak"}
                              >
                                {isLoadingTTS ? (
                                  <Loader2Icon className="size-3 animate-spin" />
                                ) : isSpeaking ? (
                                  <StopCircleIcon className="size-3" />
                                ) : (
                                  <Volume2Icon className="size-3" />
                                )}
                              </Action>
                            </Actions>
                          )}
                        </Fragment>
                      )
                    default:
                      return null
                  }
                })}
              </div>
            ))}
            {/* The stream opens (status "streaming") well before the first word: the start chunk and reasoning come first. */}
            {(status === "submitted" ||
              (status === "streaming" && !(messages.at(-1)?.role === "assistant" && hasVisibleText(messages.at(-1))))) && (
              <Loader />
            )}
            {error && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertTitle>The model couldn&apos;t answer</AlertTitle>
                <AlertDescription>{error.message}</AlertDescription>
                <AlertAction>
                  <Button variant="outline" size="sm" onClick={() => regenerate({ body: requestBody() })}>
                    Retry
                  </Button>
                </AlertAction>
              </Alert>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Suggestions */}
        <Suggestions className="mt-4">
          {suggestions.map(suggestion => (
            <Suggestion
              key={suggestion.id}
              onClick={() => onSuggestionClick(suggestion.question)}
              suggestion={suggestion.question}
              className="font-normal"
            >
              {suggestion.question}
            </Suggestion>
          ))}
        </Suggestions>

        {/* Prompt Input */}
        <PromptInput onSubmit={handleSubmit} className="mt-2 " globalDrop multiple>
          <PromptInputBody>
            <PromptInputAttachments>{attachment => <PromptInputAttachment data={attachment} />}</PromptInputAttachments>
            <PromptInputTextarea className="md:text-sm" onChange={e => setInput(e.target.value)} value={input} />
          </PromptInputBody>

          <PromptInputToolbar>
            <div className="flex items-center gap-2">
              <PromptInputTools>
                <PromptInputModelSelect onValueChange={value => setModel(value)} value={model}>
                  <PromptInputModelSelectTrigger>
                    {isLoadingModels ? (
                      <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
                    ) : (
                      <PromptInputModelSelectValue />
                    )}
                  </PromptInputModelSelectTrigger>
                  <PromptInputModelSelectContent>
                    {models.map(provider => (
                      <SelectGroup key={provider.provider}>
                        <SelectLabel>{provider.provider}</SelectLabel>
                        {provider.models.map(m => (
                          <PromptInputModelSelectItem key={m.value} value={m.value}>
                            {m.name}
                          </PromptInputModelSelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </PromptInputModelSelectContent>
                </PromptInputModelSelect>
                {supportsEffort && (
                  <PromptInputModelSelect onValueChange={setEffort} value={effort}>
                    <PromptInputModelSelectTrigger aria-label="Reasoning effort">
                      <PromptInputModelSelectValue />
                    </PromptInputModelSelectTrigger>
                    <PromptInputModelSelectContent>
                      <SelectGroup>
                        <SelectLabel>Reasoning effort</SelectLabel>
                        <PromptInputModelSelectItem value="default">Default effort</PromptInputModelSelectItem>
                        {AI_EFFORTS.map(e => (
                          <PromptInputModelSelectItem key={e} value={e}>
                            {EFFORT_LABELS[e]} effort
                          </PromptInputModelSelectItem>
                        ))}
                      </SelectGroup>
                    </PromptInputModelSelectContent>
                  </PromptInputModelSelect>
                )}
              </PromptInputTools>

              <ChatContextDialog book={book} onApply={setContext}>
                <div>
                  <Button variant="ghost" className="text-muted-foreground" size="sm">
                    <CaptionsIcon className="size-4" />
                    {context ? "Change context" : "Context"}
                  </Button>
                </div>
              </ChatContextDialog>

              {context && (
                <span className="flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs">
                  {context.label ?? `${formatTimestamp(context.start)}–${formatTimestamp(context.end)}`}
                  <button
                    type="button"
                    aria-label="Use the recent transcript again"
                    title="Use the recent transcript again"
                    onClick={() => setContext(null)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <XIcon className="size-3" />
                  </button>
                </span>
              )}

              {messages.length > 0 && (
                <Button variant="ghost" className="text-muted-foreground" size="sm" onClick={newChat}>
                  <MessageSquarePlusIcon className="size-4" />
                  New chat
                </Button>
              )}
            </div>

            {/* Submit */}
            <PromptInputSubmit disabled={!input && !status} status={status} variant="secondary" />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </div>
  )
}

export default ChatBotDemo

/** Keeps a book's conversation in localStorage, so it survives leaving the page. */
function useChatHistory(
  key: string,
  messages: ChatMessage[],
  setMessages: (messages: ChatMessage[]) => void,
  status: string
) {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved) setMessages(JSON.parse(saved) as ChatMessage[])
    } catch {
      // Unreadable history: start empty.
    }
  }, [key, setMessages])

  // Save once an answer is done, not on every streamed token.
  useEffect(() => {
    if (status !== "ready" && status !== "error") return
    if (messages.length === 0) return
    try {
      localStorage.setItem(key, JSON.stringify(messages.slice(-50)))
    } catch {
      // Storage full or blocked: history just isn't kept.
    }
  }, [key, messages, status])

  return () => {
    try {
      localStorage.removeItem(key)
    } catch {}
  }
}
