"use client";

import { useState } from "react";
import { Headphones } from "lucide-react";
import recording from "@/public/audio/drive-voice/manifest.json";

const lines = [
  {
    speaker: "Rohan · Supplier desk",
    quote: "Hi Maya, calling about invoice INV-4082 for Northstar Logistics. Did it clear purchase order matching for Friday’s close?",
    source: "Active invoice · INV-4082",
  },
  {
    speaker: "Maya · Accounts payable",
    quote: "Almost everything matched. PO-8841 confirms the base quantity and the ₹48,000 subtotal verified with zero variance.",
    source: "Purchase order PO-8841 · ₹48,000 verified",
  },
  {
    speaker: "Rohan · Supplier desk",
    quote: "Got it— is there still a hold on the freight line?",
    source: "Freight surcharge · ₹500",
  },
  {
    speaker: "Maya · Accounts payable",
    quote: "Yes. There’s a ₹500 freight surcharge that isn’t on the purchase order. Under Invoice matching v4.1, freight variances require approval before posting to the ledger.",
    source: "Invoice matching procedure · v4.1 § 4.3",
  },
  {
    speaker: "Rohan · Supplier desk",
    quote: "Understood. We uploaded the signed carrier receipt GRN-408 this morning. Can I route that into the controller queue?",
    source: "Supporting carrier receipt · GRN-408",
  },
  {
    speaker: "Maya · Accounts payable",
    quote: "Already queued with GRN-408 attached. The ERP journal update holds safely until sign-off is recorded.",
    source: "Controller approval required · Posting held",
  },
] as const;

const turns = recording.turns.map((turn, index) => {
  const start = recording.turns.slice(0, index).reduce((elapsed, previous, position) => elapsed + previous.durationMs + (recording.pausesMs[position] ?? 0), 0);
  return { start, end: start + turn.durationMs, waveform: turn.waveform, line: lines[index]! };
});

export function DriveRecordedCall() {
  const [position, setPosition] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const active = [...turns].reverse().find(({ start }) => position >= start) ?? turns[0]!;
  const portion = Math.min(1, Math.max(0, (position - active.start) / (active.end - active.start)));

  return (
    <div className="dr-recording">
      <p className="dr-kicker"><Headphones size={17} aria-hidden="true" /> Recorded call example</p>
      <audio
        controls
        preload="none"
        src={recording.audioUrl}
        aria-label="Recorded invoice review call"
        onLoadedMetadata={() => setUnavailable(false)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime * 1000)}
        onSeeked={(event) => setPosition(event.currentTarget.currentTime * 1000)}
        onError={() => setUnavailable(true)}
      />
      {unavailable && <p role="status">Audio is unavailable. Read the transcript below.</p>}
      <div className="dr-call-waveform" aria-hidden="true">
        {active.waveform.map((peak, index) => <span key={index} data-played={index / active.waveform.length < portion} style={{ height: `${Math.max(10, 100 * peak)}%` }} />)}
      </div>
      <div className="dr-call-caption">
        <strong>{active.line.speaker}</strong>
        <p>{active.line.quote}</p>
        <span>{active.line.source}</span>
      </div>
      <details className="dr-call-transcript">
        <summary>Read the complete transcript</summary>
        <ol>{lines.map((line) => <li key={line.quote}><strong>{line.speaker}</strong> {line.quote}</li>)}</ol>
      </details>
    </div>
  );
}
