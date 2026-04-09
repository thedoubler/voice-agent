"use client";
import React, { useState, useEffect } from "react";

export default function Statistics() {
  const [stats, setStats] = useState({
    totalConversations: 0,
    totalDuration: 0,
    averageDuration: 0,
    agentsUsed: [] as string[],
    conversationsByDay: [] as Array<{ date: string; count: number }>,
  });

  useEffect(() => {
    const loadStats = () => {
      try {
        const saved = localStorage.getItem('transcriptHistory');
        if (saved) {
          const transcripts = JSON.parse(saved);
          
          const total = transcripts.length;
          const totalDuration = transcripts.reduce((sum: number, t: any) => 
            sum + (t.duration || 0), 0
          );
          const avgDuration = total > 0 ? totalDuration / total : 0;
          
          const agents = Array.from(new Set(transcripts.map((t: any) => t.agentName)));
          
          // Group by date
          const byDay = transcripts.reduce((acc: any, t: any) => {
            const date = new Date(t.timestamp).toDateString();
            acc[date] = (acc[date] || 0) + 1;
            return acc;
          }, {});
          
          const conversationsByDay = Object.entries(byDay).map(([date, count]) => ({
            date,
            count: count as number,
          })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

          setStats({
            totalConversations: total,
            totalDuration,
            averageDuration: avgDuration,
            agentsUsed: agents as string[],
            conversationsByDay,
          });
        }
      } catch (e) {
        console.error('Error loading stats:', e);
      }
    };

    loadStats();
    const interval = setInterval(loadStats, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-4xl font-extrabold text-black border-b-2 border-gray-300 pb-3">Statistici</h2>

      {/* Cards cu statistici */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="text-sm text-gray-800 mb-2">Total Conversații</div>
          <div className="text-3xl font-bold">{stats.totalConversations}</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="text-sm text-gray-800 mb-2">Timp Total</div>
          <div className="text-3xl font-bold">{Math.round(stats.totalDuration / 60)}</div>
          <div className="text-xs text-gray-700 mt-1">minute</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="text-sm text-gray-800 mb-2">Durată Medie</div>
          <div className="text-3xl font-bold">{Math.round(stats.averageDuration / 60)}</div>
          <div className="text-xs text-gray-700 mt-1">minute</div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="text-sm text-gray-800 mb-2">Agenți Folosiți</div>
          <div className="text-3xl font-bold">{stats.agentsUsed.length}</div>
        </div>
      </div>

      {/* Grafic conversații pe zile */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Conversații pe Zile</h3>
        {stats.conversationsByDay.length === 0 ? (
          <div className="text-gray-700 text-center py-8">Nu există date disponibile</div>
        ) : (
          <div className="space-y-2">
            {stats.conversationsByDay.slice(-7).map((item) => (
              <div key={item.date} className="flex items-center gap-4">
                <div className="w-32 text-sm text-gray-800">{item.date}</div>
                <div className="flex-1">
                  <div className="bg-blue-100 rounded-full h-6 flex items-center">
                    <div
                      className="bg-blue-600 h-6 rounded-full flex items-center justify-end pr-2 text-white text-xs"
                      style={{ width: `${(item.count / Math.max(...stats.conversationsByDay.map(d => d.count))) * 100}%` }}
                    >
                      {item.count}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Agenți folosiți */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Agenți Folosiți</h3>
        <div className="flex flex-wrap gap-2">
          {stats.agentsUsed.length === 0 ? (
            <div className="text-gray-700">Niciun agent folosit încă</div>
          ) : (
            stats.agentsUsed.map(agent => (
              <span
                key={agent}
                className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
              >
                {agent}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

