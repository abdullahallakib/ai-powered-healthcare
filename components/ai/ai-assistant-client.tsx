"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DisclaimerBanner } from "@/components/ai/disclaimer-banner";
import { EmergencyCta } from "@/components/ai/emergency-cta";
import { AssessmentCard } from "@/components/ai/assessment-card";
import { ConversationSidebar } from "@/components/ai/conversation-sidebar";
import { cn } from "@/lib/utils";
import { Menu, Send, Loader2, Bot, User } from "lucide-react";
import type { SerializedConversation, SerializedMessage, SerializedSymptomAssessment } from "@/lib/types";

const SUGGESTED_QUESTIONS = [
  "আমার মাথা ব্যথা করছে ৩ দিন ধরে",
  "I have a sore throat and mild fever",
  "পেটে ব্যথা হচ্ছে দুই দিন ধরে",
  "I've had a persistent cough for a week",
];

type LocalMessage = SerializedMessage & { streaming?: boolean };

export function AiAssistantClient() {
  const [conversations, setConversations] = useState<SerializedConversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [creating, setCreating] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");

  const [assessment, setAssessment] = useState<SerializedSymptomAssessment | null>(null);
  const [showEmergency, setShowEmergency] = useState(false);

  const [sheetOpen, setSheetOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  async function loadConversations() {
    setLoadingConversations(true);
    try {
      const res = await fetch("/api/ai/conversations");
      const json = await res.json();
      if (res.ok) {
        setConversations(json.data?.conversations ?? []);
      } else {
        toast.error(json.error || "Could not load conversations");
      }
    } catch {
      toast.error("Could not load conversations");
    } finally {
      setLoadingConversations(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoadingConversations(true);
      try {
        const res = await fetch("/api/ai/conversations");
        const json = await res.json();
        if (cancelled) return;
        if (res.ok) {
          setConversations(json.data?.conversations ?? []);
        } else {
          toast.error(json.error || "Could not load conversations");
        }
      } catch {
        if (!cancelled) toast.error("Could not load conversations");
      } finally {
        if (!cancelled) setLoadingConversations(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadAssessment(conversationId: string) {
    try {
      const res = await fetch(`/api/ai/conversations/${conversationId}/assessment`);
      const json = await res.json();
      if (res.ok) {
        setAssessment(json.data ?? null);
        if (json.data?.emergencyFlag) setShowEmergency(true);
      }
    } catch {
      // Non-fatal — the assessment panel simply won't show.
    }
  }

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;

    async function run() {
      setLoadingMessages(true);
      setShowEmergency(false);
      try {
        const [messagesRes, assessmentRes] = await Promise.all([
          fetch(`/api/ai/conversations/${activeId}/messages`),
          fetch(`/api/ai/conversations/${activeId}/assessment`),
        ]);
        const messagesJson = await messagesRes.json();
        const assessmentJson = await assessmentRes.json();
        if (cancelled) return;

        if (messagesRes.ok) {
          setMessages(messagesJson.data ?? []);
        } else {
          toast.error(messagesJson.error || "Could not load messages");
        }
        if (assessmentRes.ok) {
          setAssessment(assessmentJson.data ?? null);
          if (assessmentJson.data?.emergencyFlag) setShowEmergency(true);
        }
      } catch {
        if (!cancelled) toast.error("Could not load messages");
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function handleCreateConversation(): Promise<string | null> {
    setCreating(true);
    try {
      const res = await fetch("/api/ai/conversations", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not start a new conversation");
        return null;
      }
      const conversation = json.data as SerializedConversation;
      setConversations((prev) => [conversation, ...prev]);
      setActiveId(conversation._id);
      setSheetOpen(false);
      return conversation._id;
    } catch {
      toast.error("Could not start a new conversation");
      return null;
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteConversation(id: string) {
    const res = await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not delete conversation");
      return;
    }
    setConversations((prev) => prev.filter((c) => c._id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
    toast.success("Conversation deleted");
  }

  async function handleSend(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    let conversationId = activeId;
    if (!conversationId) {
      conversationId = await handleCreateConversation();
      if (!conversationId) return;
    }

    setInput("");
    setSending(true);
    setShowEmergency(false);

    const userMessage: LocalMessage = {
      _id: `local-${Date.now()}`,
      conversationId,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    const assistantPlaceholder: LocalMessage = {
      _id: `local-assistant-${Date.now()}`,
      conversationId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      streaming: true,
    };
    setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);

    try {
      const res = await fetch(`/api/ai/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });

      if (!res.ok || !res.body) {
        const json = await res.json().catch(() => ({}));
        toast.error(json.error || "Could not send message");
        setMessages((prev) => prev.filter((m) => m._id !== assistantPlaceholder._id));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m._id === assistantPlaceholder._id ? { ...m, content: fullText } : m)),
        );
      }

      setMessages((prev) =>
        prev.map((m) =>
          m._id === assistantPlaceholder._id ? { ...m, content: fullText, streaming: false } : m,
        ),
      );

      if (fullText.startsWith("⚠️")) {
        setShowEmergency(true);
      }

      // Refresh the conversation list ordering and check for a finalized assessment.
      loadConversations();
      loadAssessment(conversationId);
    } catch {
      toast.error("Something went wrong while talking to the assistant");
      setMessages((prev) => prev.filter((m) => m._id !== assistantPlaceholder._id));
    } finally {
      setSending(false);
    }
  }

  const sidebarContent = (
    <ConversationSidebar
      conversations={conversations}
      loading={loadingConversations}
      activeId={activeId}
      onSelect={(id) => {
        setActiveId(id);
        setSheetOpen(false);
      }}
      onCreate={handleCreateConversation}
      onDelete={handleDeleteConversation}
      creating={creating}
    />
  );

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-7xl">
      <aside className="hidden w-72 shrink-0 border-r md:block">{sidebarContent}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b p-3 md:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" />}>
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Conversations</SheetTitle>
              {sidebarContent}
            </SheetContent>
          </Sheet>
          <span className="font-semibold">AI Health Assistant</span>
        </div>

        <div className="space-y-3 border-b p-4">
          <DisclaimerBanner />
          {showEmergency && <EmergencyCta />}
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
          {!activeId && messages.length === 0 && !loadingMessages ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <Bot className="size-10 text-muted-foreground" />
              <div>
                <p className="font-medium">How are you feeling today?</p>
                <p className="text-sm text-muted-foreground">
                  Describe your symptoms and I&apos;ll help guide you — try one of these:
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => setInput(q)}
                    className="rounded-full border px-3 py-1.5 text-xs hover:bg-accent"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : loadingMessages ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {messages.map((m) => (
                <MessageBubble key={m._id} message={m} />
              ))}
              {assessment?.status === "COMPLETED" && <AssessmentCard assessment={assessment} />}
            </>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-end gap-2 border-t p-3"
        >
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Describe your symptoms, in Bangla, English, or Banglish..."
            rows={1}
            className="max-h-32 flex-1 resize-none"
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !input.trim()} size="icon">
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: LocalMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex gap-2", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bot className="size-4" />
        </div>
      )}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        )}
      >
        {message.content || (message.streaming ? "…" : "")}
      </div>
      {isUser && (
        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <User className="size-4" />
        </div>
      )}
    </div>
  );
}
