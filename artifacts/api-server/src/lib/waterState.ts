export type WaterStatus = "Not Available" | "Dry" | "Low Water" | "Medium Water" | "High Water";

export interface WaterReading {
  available: boolean;
  value: number | null;
  percentage: number | null;
  status: WaterStatus;
  statusEmoji: string;
  updatedAt: string | null;
}

// Raw sensor reading range: 100 = empty (1%), 598 = full (100%).
const MIN_VALUE = 100;
const MAX_VALUE = 598;

// If no new reading arrives within this window, the dashboard falls back to "Not Available"
// instead of continuing to display a stale/last-known value.
const STALE_TIMEOUT_MS = 15_000;

function unavailableReading(): WaterReading {
  return {
    available: false,
    value: null,
    percentage: null,
    status: "Not Available",
    statusEmoji: "❔",
    updatedAt: null,
  };
}

let current: WaterReading = unavailableReading();
let lastReceivedAt = 0;
let staleNotified = true;

function statusForPercentage(percentage: number): { status: WaterStatus; emoji: string } {
  if (percentage <= 15) return { status: "Dry", emoji: "⚪" };
  if (percentage <= 40) return { status: "Low Water", emoji: "💧" };
  if (percentage <= 70) return { status: "Medium Water", emoji: "🌊" };
  return { status: "High Water", emoji: "💙" };
}

function buildReading(rawValue: number): WaterReading {
  const value = Math.min(MAX_VALUE, Math.max(MIN_VALUE, Math.round(rawValue)));
  // Linear map: MIN_VALUE -> 1%, MAX_VALUE -> 100%.
  const percentage = Math.round(1 + ((value - MIN_VALUE) / (MAX_VALUE - MIN_VALUE)) * 99);
  const { status, emoji } = statusForPercentage(percentage);

  return {
    available: true,
    value,
    percentage,
    status,
    statusEmoji: emoji,
    updatedAt: new Date().toISOString(),
  };
}

export function getReading(): WaterReading {
  return current;
}

export function setValue(rawValue: number): WaterReading {
  current = buildReading(rawValue);
  lastReceivedAt = Date.now();
  staleNotified = false;
  return current;
}

/**
 * Call periodically. If the last reading has gone stale (no update within
 * STALE_TIMEOUT_MS), flips state to "Not Available" and returns the new
 * reading so the caller can broadcast it. Returns null if nothing changed.
 */
export function checkStale(): WaterReading | null {
  if (current.available && !staleNotified && Date.now() - lastReceivedAt > STALE_TIMEOUT_MS) {
    current = unavailableReading();
    staleNotified = true;
    return current;
  }
  return null;
}
