'use client';

import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import {
  Plus, ChevronRight, ChevronDown, MoreHorizontal,
  Trash2, FolderPlus, Edit2, ArrowRight, MessageSquare, PanelLeftClose, PanelLeftOpen,
} from 'lucide-react';
import type { Space, Thread } from '@/hooks/useConversations';

interface Props {
  spaces: Space[];
  threads: Thread[];
  activeThreadId: string | null;
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
  onMoveThread: (threadId: string, spaceId: string | null) => void;
  onCreateSpace: (name: string) => void;
  onRenameSpace: (id: string, name: string) => void;
  onDeleteSpace: (id: string) => void;
  onToggleSpace: (id: string) => void;
}

function timeAgo(ts: number): string {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172800) return 'Yesterday';
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface ThreadItemProps {
  thread: Thread;
  active: boolean;
  spaces: Space[];
  onSelect: () => void;
  onDelete: () => void;
  onMove: (spaceId: string | null) => void;
}

function ThreadItem({ thread, active, spaces, onSelect, onDelete, onMove }: ThreadItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSpaces, setShowSpaces] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
        setShowSpaces(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const closeMenu = () => { setMenuOpen(false); setShowSpaces(false); };

  return (
    <div
      className={`group relative flex items-start gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
        active ? 'bg-teal-50 text-teal-800' : 'hover:bg-gray-100 text-gray-700'
      }`}
      onClick={onSelect}
    >
      <MessageSquare size={14} className="mt-0.5 shrink-0 text-gray-400" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium leading-tight truncate">{thread.title}</p>
        <p className="text-[10px] text-gray-400 mt-0.5">{timeAgo(thread.updatedAt)}</p>
      </div>

      {/* "..." button */}
      <button
        className="shrink-0 opacity-0 group-hover:opacity-100 rounded p-0.5 hover:bg-gray-200 transition-opacity"
        onClick={(e) => { e.stopPropagation(); setShowSpaces(false); setMenuOpen((v) => !v); }}
      >
        <MoreHorizontal size={13} className="text-gray-500" />
      </button>

      {/* Dropdown menu — inline, no fly-out */}
      {menuOpen && (
        <div
          ref={menuRef}
          className="absolute right-0 top-7 z-50 w-48 rounded-lg border border-gray-200 bg-white shadow-lg py-1 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Move to Space — click to expand inline */}
          <button
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-gray-700"
            onClick={() => setShowSpaces((v) => !v)}
          >
            <ArrowRight size={12} />
            Move to Space
            {showSpaces
              ? <ChevronDown size={11} className="ml-auto" />
              : <ChevronRight size={11} className="ml-auto" />}
          </button>

          {/* Inline space list */}
          {showSpaces && (
            <div className="border-t border-gray-100 bg-gray-50 py-1">
              <button
                className="flex w-full items-center gap-2 px-4 py-1.5 hover:bg-gray-100 text-gray-700"
                onClick={() => { onMove(null); closeMenu(); }}
              >
                🏠 <span className="truncate">Home</span>
              </button>
              {spaces.length === 0 && (
                <p className="px-4 py-1.5 text-gray-400 italic">No spaces created yet</p>
              )}
              {spaces.map((sp) => (
                <button
                  key={sp.id}
                  className="flex w-full items-center gap-2 px-4 py-1.5 hover:bg-gray-100 text-gray-700"
                  onClick={() => { onMove(sp.id); closeMenu(); }}
                >
                  {sp.icon} <span className="truncate">{sp.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-gray-100 my-1" />

          <button
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-red-50 text-red-600"
            onClick={() => { onDelete(); closeMenu(); }}
          >
            <Trash2 size={12} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

interface SpaceGroupProps {
  space: Space;
  threads: Thread[];
  activeThreadId: string | null;
  allSpaces: Space[];
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onMoveThread: (threadId: string, spaceId: string | null) => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onToggle: () => void;
}

function SpaceGroup({
  space, threads, activeThreadId, allSpaces,
  onSelectThread, onDeleteThread, onMoveThread,
  onRename, onDelete, onToggle,
}: SpaceGroupProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameVal, setNameVal] = useState(space.name);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  useEffect(() => {
    if (renaming) inputRef.current?.focus();
  }, [renaming]);

  const commitRename = () => {
    onRename(nameVal);
    setRenaming(false);
  };

  const handleRenameKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitRename();
    if (e.key === 'Escape') { setRenaming(false); setNameVal(space.name); }
  };

  return (
    <div className="mb-1">
      <div className="group flex items-center gap-1 px-2 py-1 rounded-md hover:bg-gray-100 cursor-pointer">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 min-w-0">
          {space.collapsed ? <ChevronRight size={13} className="text-gray-400" /> : <ChevronDown size={13} className="text-gray-400" />}
          <span className="text-[11px]">{space.icon}</span>
          {renaming ? (
            <input
              ref={inputRef}
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              onKeyDown={handleRenameKey}
              onBlur={commitRename}
              className="flex-1 text-xs font-semibold text-gray-800 bg-transparent border-b border-teal-400 outline-none"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="text-xs font-semibold text-gray-700 truncate">{space.name}</span>
          )}
        </button>

        <div className="relative">
          <button
            className="opacity-0 group-hover:opacity-100 rounded p-0.5 hover:bg-gray-200 transition-opacity"
            onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
          >
            <MoreHorizontal size={13} className="text-gray-500" />
          </button>
          {menuOpen && (
            <div
              ref={menuRef}
              className="absolute right-0 top-6 z-50 w-36 rounded-lg border border-gray-200 bg-white shadow-lg py-1 text-xs"
            >
              <button
                className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-gray-700"
                onClick={() => { setRenaming(true); setMenuOpen(false); }}
              >
                <Edit2 size={11} /> Rename
              </button>
              <div className="border-t border-gray-100 my-1" />
              <button
                className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-red-50 text-red-600"
                onClick={() => { onDelete(); setMenuOpen(false); }}
              >
                <Trash2 size={11} /> Delete Space
              </button>
            </div>
          )}
        </div>
      </div>

      {!space.collapsed && (
        <div className="ml-4 mt-0.5">
          {threads.length === 0 ? (
            <p className="text-[10px] text-gray-400 px-3 py-1">No threads yet</p>
          ) : (
            threads.map((t) => (
              <ThreadItem
                key={t.id}
                thread={t}
                active={t.id === activeThreadId}
                spaces={allSpaces}
                onSelect={() => onSelectThread(t.id)}
                onDelete={() => onDeleteThread(t.id)}
                onMove={(spaceId) => onMoveThread(t.id, spaceId)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({
  spaces, threads, activeThreadId,
  onSelectThread, onNewThread, onDeleteThread, onMoveThread,
  onCreateSpace, onRenameSpace, onDeleteSpace, onToggleSpace,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [addingSpace, setAddingSpace] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const newSpaceRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (addingSpace) newSpaceRef.current?.focus();
  }, [addingSpace]);

  const commitNewSpace = () => {
    if (newSpaceName.trim()) onCreateSpace(newSpaceName);
    setNewSpaceName('');
    setAddingSpace(false);
  };

  const handleSpaceKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitNewSpace();
    if (e.key === 'Escape') { setAddingSpace(false); setNewSpaceName(''); }
  };

  const homeThreads = threads.filter((t) => t.spaceId === null);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center w-12 border-r border-gray-200 bg-gray-50 py-3 gap-3">
        <button
          onClick={() => setCollapsed(false)}
          className="p-1.5 rounded-md hover:bg-gray-200 text-gray-500 transition-colors"
          title="Open sidebar"
        >
          <PanelLeftOpen size={16} />
        </button>
        <button
          onClick={onNewThread}
          className="p-1.5 rounded-md hover:bg-gray-200 text-gray-500 transition-colors"
          title="New thread"
        >
          <Plus size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-60 shrink-0 border-r border-gray-200 bg-gray-50 print:hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-200">
        <span className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
          <span className="text-base">📦</span> Zepto IRA
        </span>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1 rounded hover:bg-gray-200 text-gray-400 transition-colors"
          title="Collapse sidebar"
        >
          <PanelLeftClose size={15} />
        </button>
      </div>

      {/* New Thread */}
      <div className="px-3 pt-3 pb-2">
        <button
          onClick={onNewThread}
          className="flex items-center gap-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:border-teal-400 hover:text-teal-700 transition-colors shadow-sm"
        >
          <Plus size={13} /> New Thread
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-2 pb-4">

        {/* Spaces */}
        {(spaces.length > 0 || addingSpace) && (
          <div className="mb-3">
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Spaces</span>
              <button
                onClick={() => setAddingSpace(true)}
                className="p-0.5 rounded hover:bg-gray-200 text-gray-400 hover:text-gray-600"
                title="New space"
              >
                <FolderPlus size={12} />
              </button>
            </div>

            {addingSpace && (
              <div className="flex items-center gap-1.5 px-2 py-1 mb-1">
                <span className="text-[11px]">📁</span>
                <input
                  ref={newSpaceRef}
                  value={newSpaceName}
                  onChange={(e) => setNewSpaceName(e.target.value)}
                  onKeyDown={handleSpaceKey}
                  onBlur={commitNewSpace}
                  placeholder="Space name…"
                  className="flex-1 text-xs bg-white border border-teal-400 rounded px-2 py-0.5 outline-none text-gray-800"
                />
              </div>
            )}

            {spaces.map((sp) => (
              <SpaceGroup
                key={sp.id}
                space={sp}
                threads={threads.filter((t) => t.spaceId === sp.id)}
                activeThreadId={activeThreadId}
                allSpaces={spaces}
                onSelectThread={onSelectThread}
                onDeleteThread={onDeleteThread}
                onMoveThread={onMoveThread}
                onRename={(name) => onRenameSpace(sp.id, name)}
                onDelete={() => onDeleteSpace(sp.id)}
                onToggle={() => onToggleSpace(sp.id)}
              />
            ))}
          </div>
        )}

        {/* Add Space button (when no spaces yet) */}
        {spaces.length === 0 && !addingSpace && (
          <button
            onClick={() => setAddingSpace(true)}
            className="flex items-center gap-2 w-full px-2 py-1.5 text-[11px] text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-md transition-colors mb-2"
          >
            <FolderPlus size={12} /> Create a Space
          </button>
        )}

        {/* Home threads (no space) */}
        {homeThreads.length > 0 && (
          <div>
            {spaces.length > 0 && (
              <div className="px-2 mb-1">
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Home</span>
              </div>
            )}
            {homeThreads.map((t) => (
              <ThreadItem
                key={t.id}
                thread={t}
                active={t.id === activeThreadId}
                spaces={spaces}
                onSelect={() => onSelectThread(t.id)}
                onDelete={() => onDeleteThread(t.id)}
                onMove={(spaceId) => onMoveThread(t.id, spaceId)}
              />
            ))}
          </div>
        )}

        {threads.length === 0 && (
          <p className="text-[11px] text-gray-400 text-center px-4 pt-6 leading-relaxed">
            Start a new thread to see your conversation history here.
          </p>
        )}
      </div>
    </div>
  );
}
