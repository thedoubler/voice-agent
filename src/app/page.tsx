"use client";
import React, { Suspense } from "react";
import { TranscriptProvider } from "@/app/contexts/TranscriptContext";
import { EventProvider } from "@/app/contexts/EventContext";
import Dashboard from "./components/Dashboard";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TranscriptProvider>
        <EventProvider>
          <Dashboard onClose={() => {}} />
        </EventProvider>
      </TranscriptProvider>
    </Suspense>
  );
}
