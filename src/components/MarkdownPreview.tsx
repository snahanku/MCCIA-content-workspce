import React from "react";
import { CheckSquare, Square, Copy, Check, FileText } from "lucide-react";

interface MarkdownPreviewProps {
  content: string;
}

export default function MarkdownPreview({ content }: MarkdownPreviewProps) {
  const [copiedCodeIndex, setCopiedCodeIndex] = React.useState<number | null>(null);

  if (!content) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <FileText className="w-12 h-12 stroke-1 mb-3 text-slate-300 animate-pulse" />
        <p className="text-sm">No structured document text generated yet.</p>
      </div>
    );
  }

  // Split content by lines for custom markdown segment parsing
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  let currentBlock: "list" | "code" | "table" | null = null;
  let accumulatedList: string[] = [];
  let accumulatedCode: string[] = [];
  let codeLang = "";
  let accumulatedTableRows: string[][] = [];
  let codeIndexCounter = 0;

  const handleCopyCode = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
  };

  // Helper to parse line text inline elements (like strong, links and code spans)
  const renderInlineText = (text: string) => {
    // Escape standard code templates
    let parts: (string | React.ReactNode)[] = [text];

    // Parse bold text **bold**
    const boldRegex = /\*\*(.*?)\*\*/g;
    let newParts: (string | React.ReactNode)[] = [];
    for (const part of parts) {
      if (typeof part === "string") {
        let lastIndex = 0;
        let match;
        const matches = [];
        while ((match = boldRegex.exec(part)) !== null) {
          matches.push(match);
        }

        if (matches.length === 0) {
          newParts.push(part);
        } else {
          lastIndex = 0;
          matches.forEach((m) => {
            if (m.index > lastIndex) {
              newParts.push(part.substring(lastIndex, m.index));
            }
            newParts.push(
              <strong key={m.index} className="font-semibold text-slate-900 border-b border-sky-100 dark:text-white">
                {m[1]}
              </strong>
            );
            lastIndex = boldRegex.lastIndex;
          });
          if (lastIndex < part.length) {
            newParts.push(part.substring(lastIndex));
          }
        }
      } else {
        newParts.push(part);
      }
    }
    parts = newParts;

    // Parse inline code spans `code`
    const codeRegex = /`(.*?)`/g;
    newParts = [];
    for (const part of parts) {
      if (typeof part === "string") {
        let lastIndex = 0;
        let match;
        const matches = [];
        while ((match = codeRegex.exec(part)) !== null) {
          matches.push(match);
        }

        if (matches.length === 0) {
          newParts.push(part);
        } else {
          lastIndex = 0;
          matches.forEach((m) => {
            if (m.index > lastIndex) {
              newParts.push(part.substring(lastIndex, m.index));
            }
            newParts.push(
              <code key={m.index} className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-pink-600 dark:text-pink-400 font-mono text-xs rounded border border-slate-200 dark:border-slate-700">
                {m[1]}
              </code>
            );
            lastIndex = codeRegex.lastIndex;
          });
          if (lastIndex < part.length) {
            newParts.push(part.substring(lastIndex));
          }
        }
      } else {
        newParts.push(part);
      }
    }
    parts = newParts;

    return <>{parts}</>;
  };

  const flushCodeBlock = (key: string) => {
    const codeText = accumulatedCode.join("\n");
    const currentIndex = codeIndexCounter++;
    elements.push(
      <div key={`code-block-${key}-${currentIndex}`} className="my-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-4 py-2 bg-slate-900/60 border-b border-slate-800 text-xs font-mono text-slate-400">
          <span>{codeLang || "source code"}</span>
          <button
            onClick={() => handleCopyCode(codeText, currentIndex)}
            type="button"
            className="flex items-center gap-1.5 px-2 py-1 text-slate-300 hover:text-white transition cursor-pointer"
          >
            {copiedCodeIndex === currentIndex ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <pre className="p-4 overflow-x-auto font-mono text-xs text-slate-200 leading-relaxed">
          <code>{codeText}</code>
        </pre>
      </div>
    );
    accumulatedCode = [];
    codeLang = "";
  };

  const flushList = (key: string) => {
    elements.push(
      <ul key={`list-block-${key}`} className="my-4 pl-6 space-y-2 list-disc text-slate-700 dark:text-slate-300">
        {accumulatedList.map((item, id) => (
          <li key={id} className="leading-relaxed">
            {renderInlineText(item)}
          </li>
        ))}
      </ul>
    );
    accumulatedList = [];
  };

  const flushTable = (key: string) => {
    if (accumulatedTableRows.length === 0) return;

    // Filter out separator rows
    const actualRows = accumulatedTableRows.filter(
      (row) => !row.every((cell) => cell.trim().startsWith("-") || cell.trim() === "")
    );

    if (actualRows.length === 0) return;

    const headers = actualRows[0];
    const dataRows = actualRows.slice(1);

    elements.push(
      <div key={`table-block-${key}`} className="my-6 overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm">
        <table className="w-full text-left border-collapse font-sans text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800">
              {headers.map((cell, idx) => (
                <th key={idx} className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 border-r last:border-r-0 border-slate-200 dark:border-slate-800">
                  {cell.trim()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-800 bg-white dark:bg-transparent">
            {dataRows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                {row.map((cell, cellIdx) => (
                  <td key={cellIdx} className="px-4 py-2.5 text-slate-600 dark:text-slate-300 border-r last:border-r-0 border-slate-150 dark:border-slate-800 text-sm font-normal">
                    {renderInlineText(cell.trim())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

    accumulatedTableRows = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Code Block boundary
    if (trimmed.startsWith("```")) {
      if (currentBlock === "code") {
        flushCodeBlock(String(i));
        currentBlock = null;
      } else {
        // flush any list or table first
        if (currentBlock === "list") flushList(String(i));
        if (currentBlock === "table") flushTable(String(i));
        currentBlock = "code";
        codeLang = trimmed.substring(3).trim();
      }
      continue;
    }

    if (currentBlock === "code") {
      accumulatedCode.push(line);
      continue;
    }

    // 2. Table row parsing
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      if (currentBlock === "list") {
        flushList(String(i));
        currentBlock = null;
      }
      currentBlock = "table";
      // Split by pipeline and remove edge empty cells
      const cells = line.split("|").slice(1, -1);
      accumulatedTableRows.push(cells);
      continue;
    } else {
      if (currentBlock === "table") {
        flushTable(String(i));
        currentBlock = null;
      }
    }

    // 3. Lists and interactive checklists
    const listMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      if (currentBlock === "table") flushTable(String(i));
      currentBlock = "list";
      const listContent = listMatch[3];

      // Check if it's a checklist task
      const isChecked = listContent.startsWith("[x]") || listContent.startsWith("[X]");
      const isUnchecked = listContent.startsWith("[ ]");

      if (isChecked || isUnchecked) {
        // Flush standard list first
        if (accumulatedList.length > 0) flushList(String(i));
        const cleanTask = listContent.substring(3).trim();
        elements.push(
          <div key={`task-${i}`} className="flex items-start gap-2.5 my-2.5 pl-2">
            {isChecked ? (
              <CheckSquare className="w-5 h-5 text-sky-500 shrink-0 mt-0.5 fill-sky-50/50" />
            ) : (
              <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
            )}
            <span className={`text-sm ${isChecked ? "text-slate-400 line-through decoration-slate-300" : "text-slate-700 dark:text-slate-300"}`}>
              {renderInlineText(cleanTask)}
            </span>
          </div>
        );
      } else {
        accumulatedList.push(listContent);
      }
      continue;
    } else {
      if (currentBlock === "list" && trimmed !== "") {
        // If line is indented and we are in list-mode, append or just flush
        if (line.startsWith("  ") || line.startsWith("\t")) {
          accumulatedList.push(trimmed);
          continue;
        } else {
          flushList(String(i));
          currentBlock = null;
        }
      } else if (currentBlock === "list" && trimmed === "") {
        flushList(String(i));
        currentBlock = null;
      }
    }

    // 4. Headers
    if (trimmed.startsWith("#")) {
      const headerLevel = trimmed.match(/^#+/)?.[0].length || 1;
      const headerText = trimmed.replace(/^#+\s*/, "");

      if (headerLevel === 1) {
        elements.push(
          <h1 key={i} className="text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white mt-8 mb-4 border-b border-slate-100 dark:border-slate-800 pb-2 tracking-tight">
            {renderInlineText(headerText)}
          </h1>
        );
      } else if (headerLevel === 2) {
        elements.push(
          <h2 key={i} className="text-xl md:text-2xl font-sans font-semibold text-slate-800 dark:text-slate-150 mt-6 mb-3 tracking-tight">
            {renderInlineText(headerText)}
          </h2>
        );
      } else {
        elements.push(
          <h3 key={i} className="text-base md:text-lg font-sans font-medium text-slate-800 dark:text-slate-200 mt-5 mb-2">
            {renderInlineText(headerText)}
          </h3>
        );
      }
      continue;
    }

    // 5. Blockquotes and callouts
    if (trimmed.startsWith(">")) {
      const quoteTextRaw = trimmed.replace(/^>\s*/, "");
      // Check for custom callout labels e.g. [!NOTE] or [!WARNING]
      const calloutMatch = quoteTextRaw.match(/^\[!(NOTE|INFO|WARNING|TIP|CRITICAL)\]/i);

      if (calloutMatch) {
        const type = calloutMatch[1].toUpperCase();
        const contentStr = quoteTextRaw.replace(/^\[!(NOTE|INFO|WARNING|TIP|CRITICAL)\]\s*/i, "");
        const styleMap: Record<string, { bg: string, text: string, border: string, bgTag: string }> = {
          NOTE: { bg: "bg-blue-50/50 dark:bg-blue-950/20", text: "text-blue-800 dark:text-blue-300", border: "border-blue-500", bgTag: "bg-blue-100 dark:bg-blue-900/60" },
          INFO: { bg: "bg-sky-50/50 dark:bg-sky-950/20", text: "text-sky-800 dark:text-sky-300", border: "border-sky-500", bgTag: "bg-sky-100 dark:bg-sky-900/60" },
          WARNING: { bg: "bg-amber-50/50 dark:bg-amber-950/20", text: "text-amber-800 dark:text-amber-300", border: "border-amber-500", bgTag: "bg-amber-100 dark:bg-amber-900/60" },
          TIP: { bg: "bg-emerald-50/50 dark:bg-emerald-950/20", text: "text-emerald-800 dark:text-emerald-300", border: "border-emerald-500", bgTag: "bg-emerald-100 dark:bg-emerald-900/60" },
          CRITICAL: { bg: "bg-red-50/50 dark:bg-red-950/20", text: "text-red-800 dark:text-red-300", border: "border-red-500", bgTag: "bg-red-100 dark:bg-red-900/60" }
        };
        const activeStyle = styleMap[type] || styleMap.NOTE;

        elements.push(
          <div key={i} className={`my-4 p-4 border-l-4 rounded-r-lg ${activeStyle.border} ${activeStyle.bg} transition-colors`}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className={`text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded ${activeStyle.bgTag} ${activeStyle.text}`}>
                {type}
              </span>
            </div>
            <p className={`text-sm leading-relaxed ${activeStyle.text}`}>
              {renderInlineText(contentStr)}
            </p>
          </div>
        );
      } else {
        elements.push(
          <blockquote key={i} className="my-5 p-4 border-l-4 border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/10 italic text-slate-600 dark:text-slate-400 font-sans leading-relaxed text-sm">
            {renderInlineText(quoteTextRaw)}
          </blockquote>
        );
      }
      continue;
    }

    // 6. Horizontal separator
    if (trimmed === "---" || trimmed === "***") {
      elements.push(<hr key={i} className="my-6 border-t border-slate-200 dark:border-slate-800" />);
      continue;
    }

    // 7. Standard text paragraphs
    if (trimmed !== "") {
      elements.push(
        <p key={i} className="text-sm font-sans text-slate-600 dark:text-slate-300 leading-relaxed my-3 pb-0.5">
          {renderInlineText(line)}
        </p>
      );
    }
  }

  // Flush remaining elements
  if (currentBlock === "code") flushCodeBlock("end");
  if (currentBlock === "list") flushList("end");
  if (currentBlock === "table") flushTable("end");

  return <div className="space-y-1 pb-16">{elements}</div>;
}
