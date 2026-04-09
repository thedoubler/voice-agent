"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { v4 as uuidv4 } from "uuid";
import { RealtimeAgent } from "@openai/agents/realtime";

import { TranscriptProvider, useTranscript } from "@/app/contexts/TranscriptContext";
import { EventProvider, useEvent } from "@/app/contexts/EventContext";
import { useRealtimeSession } from "@/app/hooks/useRealtimeSession";
import { useHandleSessionHistory } from "@/app/hooks/useHandleSessionHistory";
import { convertFlowToAgentConfig } from "@/app/lib/flowToInstructions";

import type { SavedFlow, FlowNode, FlowEdge } from "@/app/types/flow";
import type { SessionStatus, TranscriptItem } from "@/app/types";

interface TestFlowPanelProps {
  flow: SavedFlow;
  nodes: FlowNode[];
  edges: FlowEdge[];
  onClose: () => void;
}

function TestFlowPanelInner({ flow, nodes, edges, onClose }: TestFlowPanelProps) {
  const {
    transcriptItems,
    addTranscriptMessage,
    addTranscriptBreadcrumb,
  } = useTranscript();
  const { logClientEvent } = useEvent();

  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("DISCONNECTED");
  const [userText, setUserText] = useState("");
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  const sdkAudioElement = useMemo(() => {
    if (typeof window === "undefined") return undefined;
    const el = document.createElement("audio");
    el.autoplay = true;
    el.style.display = "none";
    document.body.appendChild(el);
    return el;
  }, []);

  useEffect(() => {
    if (sdkAudioElement && !audioElementRef.current) {
      audioElementRef.current = sdkAudioElement;
    }
  }, [sdkAudioElement]);

  const {
    connect,
    disconnect,
    sendUserText,
    sendEvent,
    interrupt,
    mute,
  } = useRealtimeSession({
    onConnectionChange: (s) => setSessionStatus(s as SessionStatus),
    onAgentHandoff: (agentName: string) => {
      addTranscriptBreadcrumb(`Handoff: ${agentName}`);
    },
  });

  useHandleSessionHistory();

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcriptItems]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
      if (sdkAudioElement && sdkAudioElement.parentNode) {
        sdkAudioElement.parentNode.removeChild(sdkAudioElement);
      }
    };
  }, []);

  // Audio toggle
  useEffect(() => {
    if (audioElementRef.current) {
      audioElementRef.current.muted = !isAudioEnabled;
      if (isAudioEnabled) {
        audioElementRef.current.play().catch(() => {});
      } else {
        audioElementRef.current.pause();
      }
    }
    try {
      mute(!isAudioEnabled);
    } catch {
      // not connected yet
    }
  }, [isAudioEnabled]);

  const fetchEphemeralKey = async (): Promise<string | null> => {
    logClientEvent({ url: "/session" }, "fetch_session_token_request");
    const tokenResponse = await fetch("/api/session");
    const data = await tokenResponse.json();
    if (!data.client_secret?.value) {
      console.error("No ephemeral key provided by the server");
      setSessionStatus("DISCONNECTED");
      return null;
    }
    return data.client_secret.value;
  };

  const connectToRealtime = async () => {
    if (sessionStatus !== "DISCONNECTED") return;
    setSessionStatus("CONNECTING");

    try {
      const config = convertFlowToAgentConfig(nodes, edges, flow.instructions, flow.voice);

      const agent = new RealtimeAgent({
        name: flow.name || "Test Flow Agent",
        voice: config.voice as any,
        instructions: config.instructions,
        tools: [],
      });

      const EPHEMERAL_KEY = await fetchEphemeralKey();
      if (!EPHEMERAL_KEY) return;

      addTranscriptBreadcrumb(`Agent: ${agent.name}`, { voice: config.voice });

      await connect({
        getEphemeralKey: async () => EPHEMERAL_KEY,
        initialAgents: [agent],
        audioElement: sdkAudioElement,
        extraContext: { addTranscriptBreadcrumb },
      });

      // Configure VAD and trigger greeting
      sendEvent({
        type: "session.update",
        session: {
          turn_detection: {
            type: "server_vad",
            threshold: 0.9,
            prefix_padding_ms: 300,
            silence_duration_ms: 500,
            create_response: true,
          },
        },
      });

      // Trigger the agent's greeting
      const greetId = uuidv4().slice(0, 32);
      addTranscriptMessage(greetId, "user", "hi", true);
      sendEvent({
        type: "conversation.item.create",
        item: {
          id: greetId,
          type: "message",
          role: "user",
          content: [{ type: "input_text", text: "hi" }],
        },
      });
      sendEvent({ type: "response.create" });
    } catch (err) {
      console.error("Error connecting:", err);
      setSessionStatus("DISCONNECTED");
    }
  };

  const disconnectFromRealtime = () => {
    disconnect();
    setSessionStatus("DISCONNECTED");
  };

  const handleSendText = () => {
    if (!userText.trim() || sessionStatus !== "CONNECTED") return;
    interrupt();
    try {
      sendUserText(userText.trim());
    } catch (err) {
      console.error("Failed to send text:", err);
    }
    setUserText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  };

  const statusColor =
    sessionStatus === "CONNECTED"
      ? "bg-green-500"
      : sessionStatus === "CONNECTING"
        ? "bg-yellow-500"
        : "bg-gray-400";

  const statusLabel =
    sessionStatus === "CONNECTED"
      ? "Conectat"
      : sessionStatus === "CONNECTING"
        ? "Se conecteaza..."
        : "Deconectat";

  const visibleMessages = transcriptItems.filter(
    (item) => item.type === "MESSAGE" && !item.isHidden
  );

  return (
    <div className="w-[400px] border-l bg-white flex flex-col flex-shrink-0 shadow-xl animate-slide-in-right">
      {/* Header */}
      <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className={`w-2.5 h-2.5 rounded-full ${statusColor} flex-shrink-0`} />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900 truncate">
              Test: {flow.name}
            </h3>
            <p className="text-xs text-gray-500">{statusLabel}</p>
          </div>
        </div>
        <button
          onClick={() => {
            disconnectFromRealtime();
            onClose();
          }}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-800 text-lg transition-colors flex-shrink-0"
        >
          &times;
        </button>
      </div>

      {/* Transcript */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {visibleMessages.length === 0 && sessionStatus === "DISCONNECTED" && (
          <div className="text-center text-gray-400 text-sm mt-8">
            <p>Apasa &quot;Conecteaza&quot; pentru a testa flow-ul.</p>
            <p className="mt-1 text-xs text-gray-300">
              Agentul va folosi configuratia curenta.
            </p>
          </div>
        )}
        {visibleMessages.length === 0 && sessionStatus === "CONNECTING" && (
          <div className="text-center text-gray-400 text-sm mt-8">
            <p>Se conecteaza...</p>
          </div>
        )}
        {visibleMessages.map((item) => (
          <div
            key={item.itemId}
            className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                item.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-900"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">
                {item.title || "..."}
              </p>
              {item.status === "IN_PROGRESS" && item.role === "assistant" && (
                <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse ml-1" />
              )}
            </div>
          </div>
        ))}
        <div ref={transcriptEndRef} />
      </div>

      {/* Bottom controls */}
      <div className="border-t p-3 space-y-2 flex-shrink-0">
        {/* Text input */}
        {sessionStatus === "CONNECTED" && (
          <div className="flex gap-2">
            <input
              type="text"
              value={userText}
              onChange={(e) => setUserText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Scrie un mesaj..."
              className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 text-gray-900"
            />
            <button
              onClick={handleSendText}
              disabled={!userText.trim()}
              className="px-3 py-1.5 bg-teal-600 text-white rounded-md text-sm font-medium hover:bg-teal-700 disabled:bg-gray-300 transition-colors"
            >
              Trimite
            </button>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {sessionStatus === "DISCONNECTED" ? (
            <button
              onClick={connectToRealtime}
              className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-md text-sm font-semibold hover:bg-teal-700 transition-colors"
            >
              Conecteaza
            </button>
          ) : sessionStatus === "CONNECTING" ? (
            <button
              disabled
              className="flex-1 px-4 py-2 bg-gray-400 text-white rounded-md text-sm font-semibold cursor-not-allowed"
            >
              Se conecteaza...
            </button>
          ) : (
            <button
              onClick={disconnectFromRealtime}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md text-sm font-semibold hover:bg-red-700 transition-colors"
            >
              Deconecteaza
            </button>
          )}

          {/* Audio toggle */}
          <button
            onClick={() => setIsAudioEnabled(!isAudioEnabled)}
            className={`px-3 py-2 rounded-md text-sm transition-colors ${
              isAudioEnabled
                ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                : "bg-red-100 text-red-700 hover:bg-red-200"
            }`}
            title={isAudioEnabled ? "Dezactiveaza audio" : "Activeaza audio"}
          >
            {isAudioEnabled ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M17.95 6.05a8 8 0 010 11.9M11 5L6 9H2v6h4l5 4V5z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707A1 1 0 0112 5v14a1 1 0 01-1.707.707L5.586 15z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Wrapper that provides isolated Transcript & Event contexts
 * so the test panel doesn't interfere with the main app's state.
 */
export default function TestFlowPanel(props: TestFlowPanelProps) {
  return (
    <TranscriptProvider>
      <EventProvider>
        <TestFlowPanelInner {...props} />
      </EventProvider>
    </TranscriptProvider>
  );
}
