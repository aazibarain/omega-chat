"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "../context/ChatContext";

export default function ChatPage() {
  const router = useRouter();
  const { user, status, messages, sendMessage, endChat, nextMatch, reset } = useChat();
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const canChat = status === "matched";

  const chatTitle = useMemo(() => {
    if (!user) return "Anonymous";
    return user.name;
  }, [user]);

  useEffect(() => {
    if (!user) {
      router.replace("/");
      return;
    }
  }, [router, user]);

  useEffect(() => {
    if (status === "disconnected") {
      router.replace("/");
    }
  }, [status, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!draft.trim()) return;
    sendMessage(draft.trim());
    setDraft("");
  };

  const handleEnd = () => {
    endChat();
    router.push("/");
  };

  const handleNext = () => {
    setDraft("");
    nextMatch();
    router.push("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-black">
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center gap-3">
          {user ? (
            <img
              src={user.avatar}
              alt="avatar"
              className="h-11 w-11 rounded-full border border-zinc-200 dark:border-zinc-800"
            />
          ) : (
            <div className="h-11 w-11 rounded-full bg-zinc-200 dark:bg-zinc-800" />
          )}
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {chatTitle}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {status === "waiting" && "Searching for a partner…"}
              {status === "matched" && "You are now connected!"}
              {status === "disconnected" && "Partner disconnected."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-sm ring-1 ring-zinc-200 transition hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800 dark:hover:bg-zinc-800"
            onClick={handleNext}
            disabled={!canChat && status !== "disconnected"}
          >
            Next Match
          </button>
          <button
            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-500 disabled:opacity-50"
            onClick={handleEnd}
          >
            End Chat
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-3">
            {messages.map((message) => {
              const isMe = message.sender === "me";
              const isSystem = message.sender === "system";
              return (
                <div
                  key={message.id}
                  className={
                    isSystem
                      ? "mx-auto w-full max-w-md text-center text-xs text-zinc-500"
                      : `flex ${isMe ? "justify-end" : "justify-start"}`
                  }
                >
                  {!isSystem && (
                    <div
                      className={
                        `max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ` +
                        (isMe
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100")
                      }
                    >
                      {message.text}
                    </div>
                  )}
                  {isSystem && <span>{message.text}</span>}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="border-t border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center gap-2">
            <input
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder={
                canChat
                  ? "Type a message…"
                  : "Waiting for a match…"
              }
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSend();
                }
              }}
              disabled={!canChat}
            />
            <button
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              onClick={handleSend}
              disabled={!canChat || !draft.trim()}
            >
              Send
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
