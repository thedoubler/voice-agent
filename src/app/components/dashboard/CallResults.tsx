"use client";
import React, { useState, useEffect } from "react";

interface CollectedAnswer {
  questionIndex: number;
  question: string;
  answer: string;
  timestamp: string;
}

interface TranscriptEntry {
  role: string;
  text: string;
  timestamp: string;
}

interface CallResult {
  callSid: string;
  phoneNumber: string;
  callStartTime: string;
  callEndTime: string;
  durationSeconds: number;
  questions: string[];
  answers: CollectedAnswer[];
  transcript?: TranscriptEntry[];
  status: "completed" | "partial" | "no-questions";
}

export default function CallResults() {
  const [results, setResults] = useState<CallResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCallSid, setExpandedCallSid] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchResults = async () => {
    try {
      const res = await fetch("/api/twilio/call-results");
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error("Error fetching call results:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
    if (!autoRefresh) return;
    const interval = setInterval(fetchResults, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const handleDelete = async (callSid: string) => {
    if (!confirm("Sigur vrei sa stergi acest rezultat?")) return;
    try {
      await fetch(`/api/twilio/call-results?callSid=${callSid}`, { method: "DELETE" });
      setResults((prev) => prev.filter((r) => r.callSid !== callSid));
      if (expandedCallSid === callSid) setExpandedCallSid(null);
    } catch (err) {
      console.error("Error deleting result:", err);
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm("Sigur vrei sa stergi TOATE rezultatele?")) return;
    try {
      await fetch("/api/twilio/call-results", { method: "DELETE" });
      setResults([]);
      setExpandedCallSid(null);
    } catch (err) {
      console.error("Error deleting all results:", err);
    }
  };

  const exportResults = () => {
    const dataStr = JSON.stringify(results, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `call-results-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const statusBadge = (status: CallResult["status"]) => {
    const styles = {
      completed: "bg-green-100 text-green-800",
      partial: "bg-yellow-100 text-yellow-800",
      "no-questions": "bg-gray-100 text-gray-800",
    };
    const labels = {
      completed: "Complet",
      partial: "Partial",
      "no-questions": "Fara intrebari",
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">
          Rezultate Apeluri
        </h2>
        <div className="text-gray-700">Se incarca...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">
          Rezultate Apeluri
        </h2>
        <div className="flex gap-2 items-center">
          <label className="flex items-center gap-1 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            Auto-refresh
          </label>
          <button
            onClick={fetchResults}
            className="bg-gray-200 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-300 text-sm"
          >
            Reincarca
          </button>
          <button
            onClick={exportResults}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
            disabled={results.length === 0}
          >
            Export JSON
          </button>
          <button
            onClick={handleDeleteAll}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
            disabled={results.length === 0}
          >
            Sterge Toate
          </button>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center text-gray-700">
          <p className="text-lg mb-2">Niciun rezultat de apel inca.</p>
          <p className="text-sm">
            Rezultatele vor aparea aici dupa ce efectuezi apeluri cu intrebari configurate.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                  Data/Ora
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                  Numar Telefon
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                  Durata
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                  Raspunsuri
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                  Status
                </th>
                <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                  Actiuni
                </th>
              </tr>
            </thead>
            <tbody>
              {results.map((result) => (
                <React.Fragment key={result.callSid}>
                  <tr
                    className={`border-b hover:bg-gray-50 cursor-pointer transition-colors ${
                      expandedCallSid === result.callSid ? "bg-blue-50" : ""
                    }`}
                    onClick={() =>
                      setExpandedCallSid(
                        expandedCallSid === result.callSid ? null : result.callSid
                      )
                    }
                  >
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {formatDate(result.callStartTime)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 font-mono">
                      {result.phoneNumber || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {formatDuration(result.durationSeconds)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {result.answers.length}/{result.questions.length}
                      {result.transcript && result.transcript.length > 0 && (
                        <span className="ml-1 text-xs text-gray-800">
                          ({result.transcript.length} mesaje)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">{statusBadge(result.status)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(result.callSid);
                        }}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Sterge
                      </button>
                    </td>
                  </tr>
                  {expandedCallSid === result.callSid && (
                    <tr>
                      <td colSpan={6} className="px-4 py-4 bg-blue-50">
                        <div className="space-y-3">
                          <div className="text-xs text-gray-700 font-mono">
                            CallSid: {result.callSid}
                          </div>
                          {result.answers.length === 0 ? (
                            <p className="text-gray-700 text-sm italic">
                              Nu au fost colectate raspunsuri in acest apel.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {result.answers.map((a, idx) => (
                                <div
                                  key={idx}
                                  className="bg-white rounded-lg p-3 border border-blue-200"
                                >
                                  <div className="flex items-start gap-3">
                                    <span className="bg-blue-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                                      {a.questionIndex + 1}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <div className="text-sm font-medium text-gray-800">
                                        {a.question}
                                      </div>
                                      <div className="text-sm text-gray-900 mt-1 bg-gray-50 p-2 rounded">
                                        {a.answer}
                                      </div>
                                      <div className="text-xs text-gray-800 mt-1">
                                        {formatDate(a.timestamp)}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {/* Show unanswered questions */}
                          {result.answers.length < result.questions.length && (
                            <div className="mt-3">
                              <p className="text-xs font-medium text-gray-700 mb-1">
                                Intrebari fara raspuns:
                              </p>
                              {result.questions.map((q, idx) => {
                                const answered = result.answers.some(
                                  (a) => a.questionIndex === idx
                                );
                                if (answered) return null;
                                return (
                                  <div
                                    key={idx}
                                    className="text-sm text-gray-800 italic ml-9"
                                  >
                                    {idx + 1}. {q}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Show transcript */}
                          {result.transcript && result.transcript.length > 0 && (
                            <div className="mt-4">
                              <p className="text-xs font-medium text-gray-700 mb-2">
                                Transcript conversatie:
                              </p>
                              <div className="space-y-1 max-h-64 overflow-y-auto">
                                {result.transcript.map((entry, idx) => (
                                  <div
                                    key={idx}
                                    className={`text-sm p-2 rounded ${
                                      entry.role === "caller"
                                        ? "bg-gray-100 text-gray-800"
                                        : "bg-blue-100 text-blue-900"
                                    }`}
                                  >
                                    <span className="font-medium">
                                      {entry.role === "caller" ? "Apelant" : "Agent"}:
                                    </span>{" "}
                                    {entry.text}
                                    <span className="text-xs text-gray-800 ml-2">
                                      {new Date(entry.timestamp).toLocaleTimeString("ro-RO")}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-sm text-gray-800 text-right">
        {results.length} rezultat{results.length !== 1 ? "e" : ""} total
      </div>
    </div>
  );
}
