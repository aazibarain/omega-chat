"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

export type ChatMessage = {
  id: string;
  text: string;
  sender: "me" | "them" | "system";
  timestamp: number;
};

export type ChatUser = {
  name: string;
  avatar: string;
};

type ChatState = {
  user: ChatUser | null;
  status: "idle" | "waiting" | "matched" | "disconnected";
  roomId: string | null;
  messages: ChatMessage[];
  socket: Socket | null;
  startChat: (user: ChatUser) => void;
  sendMessage: (text: string) => void;
  endChat: () => void;
  nextMatch: () => void;
  reset: () => void;
};

const ChatContext = createContext<ChatState | undefined>(undefined);

function createId() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function addSystemMessage(messages: ChatMessage[], text: string): ChatMessage[] {
  return [
    ...messages,
    { id: createId(), text, sender: "system", timestamp: Date.now() },
  ];
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ChatUser | null>(null);
  const [status, setStatus] = useState<ChatState["status"]>("idle");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);

  const reset = useCallback(() => {
    setUser(null);
    setStatus("idle");
    setRoomId(null);
    setMessages([]);
    if (socket) {
      socket.disconnect();
    }
    setSocket(null);
  }, [socket]);

  const handleDisconnect = useCallback(() => {
    setStatus("disconnected");
  }, []);

  const startChat = useCallback(
    (userInfo: ChatUser) => {
      setUser(userInfo);
      setStatus("waiting");
      setMessages((prev) => addSystemMessage(prev, "Searching for a partner…"));

      const newSocket = io(BACKEND_URL, {
        transports: ["websocket"],
      });

      setSocket(newSocket);

      newSocket.on("connect", () => {
        newSocket.emit("find_match");
      });

      newSocket.on("waiting", () => {
        setStatus("waiting");
      });

      newSocket.on("matched", ({ roomId: matchedRoomId }) => {
        setStatus("matched");
        setRoomId(matchedRoomId);
        setMessages((prev) => addSystemMessage(prev, "Matched! Start chatting."));
      });

      newSocket.on("receive_message", ({ message }) => {
        setMessages((prev) => [
          ...prev,
          { id: createId(), text: message, sender: "them", timestamp: Date.now() },
        ]);
      });

      newSocket.on("partner_left", () => {
        setMessages((prev) => addSystemMessage(prev, "Your partner left the chat."));
        window.location.href = "/";
      });

      newSocket.on("partner_disconnected", () => {
        setMessages((prev) => addSystemMessage(prev, "Your partner disconnected."));
        window.location.href = "/";
      });

      newSocket.on("partner_ended", () => {
        setMessages((prev) => addSystemMessage(prev, "Your partner ended the chat."));
        window.location.href = "/";
      });

      newSocket.on("disconnect", () => {
        setStatus("idle");
      });
    },
    []
  );

  const sendMessage = useCallback(
    (text: string) => {
      if (!socket || !roomId) return;
      socket.emit("send_message", { roomId, message: text });
      setMessages((prev) => [
        ...prev,
        { id: createId(), text, sender: "me", timestamp: Date.now() },
      ]);
    },
    [roomId, socket]
  );

  const endChat = useCallback(() => {
    if (!socket) return;
    socket.emit("end_chat");
    setStatus("disconnected");
    setRoomId(null);
    setMessages((prev) => addSystemMessage(prev, "You ended the chat."));
  }, [socket]);

  const nextMatch = useCallback(() => {
    if (!socket) return;
    setStatus("waiting");
    setMessages((prev) => addSystemMessage(prev, "Searching for a new partner…"));
    socket.emit("next_match");
  }, [socket]);

  const value = useMemo(
    () => ({
      user,
      status,
      roomId,
      messages,
      socket,
      startChat,
      sendMessage,
      endChat,
      nextMatch,
      reset,
    }),
    [endChat, messages, nextMatch, reset, roomId, sendMessage, socket, startChat, status, user]
  );

  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useChat must be used within ChatProvider");
  }
  return ctx;
}
