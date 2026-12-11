"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  Code2,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  darkMode: boolean;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  darkMode,
  placeholder = "Write historical details, architecture notes, or facts...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [sourceMode, setSourceMode] = useState(false);

  useEffect(() => {
    if (sourceMode || !editorRef.current) return;
    if (editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value, sourceMode]);

  const exec = (command: string, cmdValue?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, cmdValue);
    onChange(editorRef.current.innerHTML);
  };

  const addLink = () => {
    const url = window.prompt("Enter link URL (https:// or /...):");
    if (!url) return;
    exec("createLink", url.trim());
  };

  const borderCls = darkMode ? "border-white/15" : "border-slate-200";
  const toolbarBg = darkMode ? "bg-white/5" : "bg-slate-50";
  const btnCls = darkMode
    ? "p-1.5 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
    : "p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-700 cursor-pointer";
  const areaCls = darkMode
    ? "bg-white/5 text-white placeholder:text-slate-400"
    : "bg-white text-slate-900 placeholder:text-slate-400";

  return (
    <div className={`rounded-xl border overflow-hidden ${borderCls}`}>
      <div
        className={`px-2.5 py-1.5 border-b flex flex-wrap items-center justify-between gap-1 ${borderCls} ${toolbarBg}`}
      >
        <div className="flex flex-wrap items-center gap-0.5">
          {!sourceMode && (
            <>
              <button
                type="button"
                onClick={() => exec("bold")}
                className={btnCls}
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec("italic")}
                className={btnCls}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec("formatBlock", "<h3>")}
                className={btnCls}
                title="Subheading"
              >
                <Heading3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec("insertUnorderedList")}
                className={btnCls}
                title="Bulleted list"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec("insertOrderedList")}
                className={btnCls}
                title="Numbered list"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exec("formatBlock", "<blockquote>")}
                className={btnCls}
                title="Quote"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={addLink}
                className={btnCls}
                title="Insert Link"
              >
                <Link2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSourceMode((prev) => !prev)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
            sourceMode
              ? "bg-[#0b4635] text-white"
              : "hover:bg-black/10 text-slate-500"
          }`}
          title="Toggle HTML view"
        >
          <Code2 className="w-3 h-3" />
          {sourceMode ? "Visual" : "HTML"}
        </button>
      </div>

      {sourceMode ? (
        <textarea
          rows={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full p-3 text-xs font-mono focus:outline-none ${areaCls}`}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          data-placeholder={placeholder}
          className={`min-h-[140px] max-h-72 overflow-y-auto p-3 text-xs leading-relaxed focus:outline-none [&_h3]:text-sm [&_h3]:font-extrabold [&_h3]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#38b058] [&_blockquote]:pl-3 [&_blockquote]:italic [&_p]:mb-2 ${areaCls}`}
        />
      )}
    </div>
  );
}
