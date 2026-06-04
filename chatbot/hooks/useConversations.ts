'use client';

import { useState, useCallback, useEffect } from 'react';

export interface Space {
  id: string;
  name: string;
  icon: string;
  collapsed: boolean;
}

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Thread {
  id: string;
  title: string;
  spaceId: string | null; // null = Home
  messages: StoredMessage[];
  createdAt: number;
  updatedAt: number;
}

interface State {
  spaces: Space[];
  threads: Thread[];
  activeThreadId: string | null;
}

const STORAGE_KEY = 'zepto-conversations-v1';

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function truncate(text: string, n = 52): string {
  return text.length > n ? text.slice(0, n).trimEnd() + '…' : text;
}

function persist(state: State) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full — ignore
  }
}

const EMPTY: State = { spaces: [], threads: [], activeThreadId: null };

export function useConversations() {
  const [state, setState] = useState<State>(EMPTY);
  const [hydrated, setHydrated] = useState(false);

  // Load from localStorage after mount (avoids SSR mismatch)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState(JSON.parse(raw));
    } catch {
      // corrupt storage — start fresh
    }
    setHydrated(true);
  }, []);

  // Persist on every state change
  useEffect(() => {
    if (hydrated) persist(state);
  }, [state, hydrated]);

  const update = useCallback((fn: (prev: State) => State) => {
    setState(fn);
  }, []);

  // ── Thread actions ─────────────────────────────────────────────────

  const createThread = useCallback((firstUserMessage: string, spaceId: string | null = null): string => {
    const id = uid();
    const thread: Thread = {
      id,
      title: truncate(firstUserMessage),
      spaceId,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    update((s) => ({ ...s, threads: [thread, ...s.threads], activeThreadId: id }));
    return id;
  }, [update]);

  const selectThread = useCallback((threadId: string) => {
    update((s) => ({ ...s, activeThreadId: threadId }));
  }, [update]);

  const updateThreadMessages = useCallback((threadId: string, messages: StoredMessage[]) => {
    update((s) => ({
      ...s,
      threads: s.threads.map((t) =>
        t.id === threadId ? { ...t, messages, updatedAt: Date.now() } : t,
      ),
    }));
  }, [update]);

  const deleteThread = useCallback((threadId: string) => {
    update((s) => {
      const threads = s.threads.filter((t) => t.id !== threadId);
      const activeThreadId = s.activeThreadId === threadId
        ? (threads[0]?.id ?? null)
        : s.activeThreadId;
      return { ...s, threads, activeThreadId };
    });
  }, [update]);

  const moveThread = useCallback((threadId: string, spaceId: string | null) => {
    update((s) => ({
      ...s,
      threads: s.threads.map((t) => t.id === threadId ? { ...t, spaceId } : t),
    }));
  }, [update]);

  const startNewThread = useCallback(() => {
    update((s) => ({ ...s, activeThreadId: null }));
  }, [update]);

  // ── Space actions ──────────────────────────────────────────────────

  const createSpace = useCallback((name: string): string => {
    const id = uid();
    const space: Space = { id, name: name.trim() || 'New Space', icon: '📁', collapsed: false };
    update((s) => ({ ...s, spaces: [...s.spaces, space] }));
    return id;
  }, [update]);

  const renameSpace = useCallback((spaceId: string, name: string) => {
    update((s) => ({
      ...s,
      spaces: s.spaces.map((sp) => sp.id === spaceId ? { ...sp, name: name.trim() || sp.name } : sp),
    }));
  }, [update]);

  const deleteSpace = useCallback((spaceId: string) => {
    update((s) => ({
      ...s,
      spaces: s.spaces.filter((sp) => sp.id !== spaceId),
      // Move threads that were in the deleted space to Home
      threads: s.threads.map((t) => t.spaceId === spaceId ? { ...t, spaceId: null } : t),
    }));
  }, [update]);

  const toggleSpaceCollapsed = useCallback((spaceId: string) => {
    update((s) => ({
      ...s,
      spaces: s.spaces.map((sp) => sp.id === spaceId ? { ...sp, collapsed: !sp.collapsed } : sp),
    }));
  }, [update]);

  // ── Derived ────────────────────────────────────────────────────────

  const activeThread = state.threads.find((t) => t.id === state.activeThreadId) ?? null;

  return {
    spaces: state.spaces,
    threads: state.threads,
    activeThreadId: state.activeThreadId,
    activeThread,
    hydrated,
    createThread,
    selectThread,
    updateThreadMessages,
    deleteThread,
    moveThread,
    startNewThread,
    createSpace,
    renameSpace,
    deleteSpace,
    toggleSpaceCollapsed,
  };
}
