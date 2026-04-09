"use client";
import React, { useState, useEffect } from "react";

interface TranscriptEntry {
  id: string;
  timestamp: string;
  agentName: string;
  userMessage: string;
  agentResponse: string;
  duration?: number;
}

export default function TranscriptLogs() {
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [selectedTranscript, setSelectedTranscript] = useState<TranscriptEntry | null>(null);

  // Încarcă transcripturile din localStorage
  useEffect(() => {
    const loadTranscripts = () => {
      try {
        const saved = localStorage.getItem('transcriptHistory');
        if (saved) {
          const parsed = JSON.parse(saved);
          setTranscripts(parsed);
        }
      } catch (e) {
        console.error('Error loading transcripts:', e);
      }
    };

    loadTranscripts();
    // Actualizează la fiecare 2 secunde pentru a captura conversații noi
    const interval = setInterval(loadTranscripts, 2000);
    return () => clearInterval(interval);
  }, []);

  // Obține lista de agenți unici
  const uniqueAgents = Array.from(new Set(transcripts.map(t => t.agentName)));

  // Filtrează transcripturile
  const filteredTranscripts = transcripts.filter(transcript => {
    const matchesSearch = 
      transcript.userMessage.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transcript.agentResponse.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transcript.agentName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesAgent = selectedAgent === "all" || transcript.agentName === selectedAgent;
    
    const matchesDate = dateFilter === "all" || 
      new Date(transcript.timestamp).toDateString() === new Date(dateFilter).toDateString();
    
    return matchesSearch && matchesAgent && matchesDate;
  });

  const exportTranscripts = () => {
    const dataStr = JSON.stringify(filteredTranscripts, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcripts-${new Date().toISOString()}.json`;
    link.click();
  };

  const clearTranscripts = () => {
    if (confirm('Ești sigur că vrei să ștergi toate transcripturile?')) {
      localStorage.removeItem('transcriptHistory');
      setTranscripts([]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">Loguri Conversații</h2>
        <div className="flex gap-2">
          <button
            onClick={exportTranscripts}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
          >
            Export JSON
          </button>
          <button
            onClick={clearTranscripts}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
          >
            Șterge Toate
          </button>
        </div>
      </div>

      {/* Filtre */}
      <div className="bg-white p-4 rounded-lg shadow grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Căutare</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Caută în conversații..."
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Agent</label>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          >
            <option value="all">Toți agenții</option>
            {uniqueAgents.map(agent => (
              <option key={agent} value={agent}>{agent}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Dată</label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
      </div>

      {/* Lista de transcripturi */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b">
          <div className="text-base font-medium text-gray-700">
            {filteredTranscripts.length} conversații găsite
          </div>
        </div>
        <div className="divide-y max-h-96 overflow-y-auto">
          {filteredTranscripts.length === 0 ? (
            <div className="p-8 text-center text-gray-700">
              Nu există conversații salvate. Conversațiile vor apărea aici după ce vor fi finalizate.
            </div>
          ) : (
            filteredTranscripts.map((transcript) => (
              <div
                key={transcript.id}
                className="p-4 hover:bg-gray-50 cursor-pointer"
                onClick={() => setSelectedTranscript(transcript)}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="font-medium">{transcript.agentName}</div>
                    <div className="text-sm font-medium text-gray-700">
                      {new Date(transcript.timestamp).toLocaleString('ro-RO')}
                    </div>
                  </div>
                  {transcript.duration && (
                    <div className="text-sm font-medium text-gray-800">
                      {Math.round(transcript.duration / 60)} min
                    </div>
                  )}
                </div>
                <div className="text-base text-gray-800 line-clamp-2">
                  <strong className="font-semibold">Utilizator:</strong> {transcript.userMessage.substring(0, 100)}
                  {transcript.userMessage.length > 100 && '...'}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal pentru detalii transcript */}
      {selectedTranscript && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Detalii Conversație</h3>
              <button
                onClick={() => setSelectedTranscript(null)}
                className="text-gray-700 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-sm text-gray-800 mb-1">Agent</div>
                <div className="font-medium">{selectedTranscript.agentName}</div>
              </div>
              <div>
                <div className="text-sm text-gray-800 mb-1">Data și Ora</div>
                <div>{new Date(selectedTranscript.timestamp).toLocaleString('ro-RO')}</div>
              </div>
              <div>
                <div className="text-sm text-gray-800 mb-1">Mesaj Utilizator</div>
                <div className="bg-gray-50 p-3 rounded-lg">{selectedTranscript.userMessage}</div>
              </div>
              <div>
                <div className="text-sm text-gray-800 mb-1">Răspuns Agent</div>
                <div className="bg-blue-50 p-3 rounded-lg">{selectedTranscript.agentResponse}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

