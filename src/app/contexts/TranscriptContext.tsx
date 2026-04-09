"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  FC,
  PropsWithChildren,
} from "react";
import { v4 as uuidv4 } from "uuid";
import { TranscriptItem } from "@/app/types";

type TranscriptContextValue = {
  transcriptItems: TranscriptItem[];
  addTranscriptMessage: (
    itemId: string,
    role: "user" | "assistant",
    text: string,
    isHidden?: boolean,
  ) => void;
  updateTranscriptMessage: (itemId: string, text: string, isDelta: boolean) => void;
  addTranscriptBreadcrumb: (title: string, data?: Record<string, any>) => void;
  toggleTranscriptItemExpand: (itemId: string) => void;
  updateTranscriptItem: (itemId: string, updatedProperties: Partial<TranscriptItem>) => void;
};

const TranscriptContext = createContext<TranscriptContextValue | undefined>(undefined);

export const TranscriptProvider: FC<PropsWithChildren> = ({ children }) => {
  const [transcriptItems, setTranscriptItems] = useState<TranscriptItem[]>([]);

  // Salvează transcripturile în localStorage când se finalizează o conversație
  useEffect(() => {
    if (transcriptItems.length === 0) return;

    // Verifică dacă toate mesajele sunt finalizate (status: DONE)
    const allDone = transcriptItems
      .filter(item => item.type === 'MESSAGE')
      .every(item => item.status === 'DONE');

    if (allDone && transcriptItems.filter(item => item.type === 'MESSAGE').length > 0) {
      // Construiește un entry de conversație
      const messages = transcriptItems.filter(item => item.type === 'MESSAGE');
      const userMessages = messages.filter(m => m.role === 'user');
      const assistantMessages = messages.filter(m => m.role === 'assistant');

      if (userMessages.length > 0 && assistantMessages.length > 0) {
        // Găsește agentul din breadcrumb
        const agentBreadcrumb = transcriptItems.find(
          item => item.type === 'BREADCRUMB' && item.title?.includes('Agent:')
        );
        const agentName = agentBreadcrumb?.data?.name || 'unknown';

        const conversationEntry = {
          id: `conv-${Date.now()}`,
          timestamp: new Date().toISOString(),
          agentName,
          userMessage: userMessages.map(m => m.title).join(' '),
          agentResponse: assistantMessages.map(m => m.title).join(' '),
          duration: messages.length > 0 
            ? Date.now() - (messages[0]?.createdAtMs || Date.now())
            : 0,
        };

        // Salvează în localStorage
        try {
          const existing = localStorage.getItem('transcriptHistory');
          const history = existing ? JSON.parse(existing) : [];
          
          // Verifică dacă această conversație nu există deja
          const exists = history.some((h: any) => 
            h.agentName === conversationEntry.agentName &&
            h.userMessage === conversationEntry.userMessage &&
            Math.abs(new Date(h.timestamp).getTime() - new Date(conversationEntry.timestamp).getTime()) < 5000
          );

          if (!exists) {
            history.push(conversationEntry);
            localStorage.setItem('transcriptHistory', JSON.stringify(history));
          }
        } catch (e) {
          console.error('Error saving transcript:', e);
        }
      }
    }
  }, [transcriptItems]);

  function newTimestampPretty(): string {
    const now = new Date();
    const time = now.toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const ms = now.getMilliseconds().toString().padStart(3, "0");
    return `${time}.${ms}`;
  }

  const addTranscriptMessage: TranscriptContextValue["addTranscriptMessage"] = (itemId, role, text = "", isHidden = false) => {
    setTranscriptItems((prev) => {
      if (prev.some((log) => log.itemId === itemId && log.type === "MESSAGE")) {
        console.warn(`[addTranscriptMessage] skipping; message already exists for itemId=${itemId}, role=${role}, text=${text}`);
        return prev;
      }

      const newItem: TranscriptItem = {
        itemId,
        type: "MESSAGE",
        role,
        title: text,
        expanded: false,
        timestamp: newTimestampPretty(),
        createdAtMs: Date.now(),
        status: "IN_PROGRESS",
        isHidden,
      };

      return [...prev, newItem];
    });
  };

  const updateTranscriptMessage: TranscriptContextValue["updateTranscriptMessage"] = (itemId, newText, append = false) => {
    setTranscriptItems((prev) =>
      prev.map((item) => {
        if (item.itemId === itemId && item.type === "MESSAGE") {
          return {
            ...item,
            title: append ? (item.title ?? "") + newText : newText,
          };
        }
        return item;
      })
    );
  };

  const addTranscriptBreadcrumb: TranscriptContextValue["addTranscriptBreadcrumb"] = (title, data) => {
    setTranscriptItems((prev) => [
      ...prev,
      {
        itemId: `breadcrumb-${uuidv4()}`,
        type: "BREADCRUMB",
        title,
        data,
        expanded: false,
        timestamp: newTimestampPretty(),
        createdAtMs: Date.now(),
        status: "DONE",
        isHidden: false,
      },
    ]);
  };

  const toggleTranscriptItemExpand: TranscriptContextValue["toggleTranscriptItemExpand"] = (itemId) => {
    setTranscriptItems((prev) =>
      prev.map((log) =>
        log.itemId === itemId ? { ...log, expanded: !log.expanded } : log
      )
    );
  };

  const updateTranscriptItem: TranscriptContextValue["updateTranscriptItem"] = (itemId, updatedProperties) => {
    setTranscriptItems((prev) =>
      prev.map((item) =>
        item.itemId === itemId ? { ...item, ...updatedProperties } : item
      )
    );
  };

  return (
    <TranscriptContext.Provider
      value={{
        transcriptItems,
        addTranscriptMessage,
        updateTranscriptMessage,
        addTranscriptBreadcrumb,
        toggleTranscriptItemExpand,
        updateTranscriptItem,
      }}
    >
      {children}
    </TranscriptContext.Provider>
  );
};

export function useTranscript() {
  const context = useContext(TranscriptContext);
  if (!context) {
    throw new Error("useTranscript must be used within a TranscriptProvider");
  }
  return context;
}