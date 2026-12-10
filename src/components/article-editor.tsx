"use client";

import { useEffect, useRef, useState } from "react";
import { Bold, List, ListOrdered } from "lucide-react";

import { articleContentToEditorHtml } from "@/lib/article-content";

const markerColors = [
  { value: "primary", label: "Navy" },
  { value: "emerald", label: "Emerald" },
  { value: "neutral", label: "Neutral" },
] as const;

type ArticleEditorProps = {
  initialContent: string;
  onChange: (content: string) => void;
};

export function ArticleEditor({ initialContent, onChange }: ArticleEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [markerColor, setMarkerColor] = useState<(typeof markerColors)[number]["value"]>("neutral");
  const [initialHtml] = useState(() => articleContentToEditorHtml(initialContent));

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = initialHtml;
    }
  }, [initialHtml]);

  const currentList = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    let current = selection?.anchorNode ?? null;

    while (current && current !== editor) {
      if (current instanceof HTMLElement && (current.tagName === "OL" || current.tagName === "UL")) {
        return current;
      }
      current = current.parentNode;
    }

    return null;
  };

  const updateContent = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const runCommand = (command: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false);
    currentList()?.setAttribute("data-marker-color", markerColor);
    updateContent();
  };

  const setListColor = (color: (typeof markerColors)[number]["value"]) => {
    setMarkerColor(color);
    currentList()?.setAttribute("data-marker-color", color);
    updateContent();
  };

  const syncMarkerColor = () => {
    const color = currentList()?.getAttribute("data-marker-color");
    if (color === "primary" || color === "emerald" || color === "neutral") {
      setMarkerColor(color);
    } else if (color === null) {
      setMarkerColor("neutral");
    }
  };

  return (
    <div className="space-y-2">
      <div
        role="toolbar"
        aria-label="Article formatting"
        className="flex flex-wrap items-center gap-1 rounded-t-lg border border-border bg-secondary p-2"
      >
        <button
          type="button"
          aria-label="Bold"
          title="Bold (Ctrl/Cmd+B)"
          onMouseDown={(event) => {
            event.preventDefault();
            runCommand("bold");
          }}
          className="grid h-9 w-9 place-items-center rounded-md text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Numbered list"
          title="Numbered list"
          onMouseDown={(event) => {
            event.preventDefault();
            runCommand("insertOrderedList");
          }}
          className="grid h-9 w-9 place-items-center rounded-md text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Bulleted list"
          title="Bulleted list"
          onMouseDown={(event) => {
            event.preventDefault();
            runCommand("insertUnorderedList");
          }}
          className="grid h-9 w-9 place-items-center rounded-md text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <List className="h-4 w-4" />
        </button>
        <span className="mx-1 h-6 border-l border-border" aria-hidden="true" />
        <span className="px-1 text-xs text-muted-foreground">Marker</span>
        {markerColors.map((color) => (
          <button
            key={color.value}
            type="button"
            aria-label={`${color.label} list markers`}
            aria-pressed={markerColor === color.value}
            title={`${color.label} list markers`}
            data-marker-color={color.value}
            onMouseDown={(event) => {
              event.preventDefault();
              setListColor(color.value);
            }}
            className="article-marker-swatch h-7 rounded-md border border-border px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {color.label}
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Article body"
        aria-multiline="true"
        onInput={updateContent}
        onKeyUp={syncMarkerColor}
        onMouseUp={syncMarkerColor}
        onKeyDown={(event) => {
          if (event.key !== "Tab" || !currentList()) return;
          event.preventDefault();
          document.execCommand(event.shiftKey ? "outdent" : "indent", false);
          updateContent();
        }}
        className="article-prose article-editor min-h-56 rounded-b-lg border border-t-0 border-border bg-background px-4 py-3 text-sm leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <p className="text-xs text-muted-foreground">
        Select text to format. Use Tab / Shift+Tab in a list to indent / outdent.
      </p>
    </div>
  );
}
