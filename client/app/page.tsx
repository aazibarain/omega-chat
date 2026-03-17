"use client";

import { useRouter } from "next/navigation";
import { useChat } from "./context/ChatContext";
import { getRandomIdentity } from "./utils/identity";

export default function Home() {
  const router = useRouter();
  const { startChat, status, user } = useChat();

  const handleStart = () => {
    const identity = getRandomIdentity();
    startChat(identity);
    router.push("/chat");
  };

  // If status is "waiting" and user exists, they came from "next match" - navigate to chat
  if (status === "waiting" && user) {
    router.push("/chat");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-8 px-6 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-semibold text-zinc-900 dark:text-zinc-50">
            Anonymous 1‑on‑1 Chat
          </h1>
          <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-300">
            Connect instantly with a random stranger. No login, no history, no data stored.
          </p>
        </div>

        <button
          className="rounded-xl bg-indigo-600 px-8 py-4 text-lg font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={handleStart}
          disabled={status === "waiting" || status === "matched"}
        >
          {status === "waiting" ? "Searching…" : "Start Chatting"}
        </button>

        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Tip: Open this site in two windows to test chatting with yourself.
        </p>
      </main>
    </div>
  );
}
