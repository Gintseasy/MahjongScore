"use client";

import { useSyncExternalStore } from "react";

/**
 * 這次登入期間的改名紀錄：目前名字 → 這次登入時的原本名字。
 * 存在 sessionStorage：重新整理還在，關掉分頁、登入或登出時清除。
 */
export type RenameHistory = Readonly<Record<string, string>>;

const KEY = "mahjong:rename-history";
const EMPTY: RenameHistory = {};
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cached: RenameHistory = EMPTY;

function read(): RenameHistory {
  const raw = sessionStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = raw ? JSON.parse(raw) : EMPTY;
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function write(history: Record<string, string>) {
  sessionStorage.setItem(KEY, JSON.stringify(history));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRenameHistory(): RenameHistory {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** 記錄一次改名（包含復原）。改回原本的名字時，紀錄會被移除 */
export function recordRename(from: string, to: string) {
  const history = { ...read() };
  const original = history[from] ?? from;
  delete history[from];
  if (original !== to) history[to] = original;
  write(history);
}

/** 登入、登出時呼叫，讓紀錄只屬於同一次登入 */
export function clearRenameHistory() {
  sessionStorage.removeItem(KEY);
}
