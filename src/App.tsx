import React from "react";
import { 
  Sparkles, 
  Pencil,
  Mail, 
  ShoppingBag, 
  Globe, 
  User, 
  DollarSign, 
  Presentation, 
  Tv, 
  TrendingUp, 
  FileText, 
  Compass, 
  PenTool, 
  Copy, 
  Save, 
  Download, 
  Search, 
  Trash2, 
  Loader2, 
  Monitor, 
  Smartphone, 
  Code2, 
  Check, 
  ExternalLink, 
  Eye, 
  Plus, 
  ChevronRight,
  AlertCircle,
  HelpCircle,
  X,
  History,
  ArrowRight,
  DownloadCloud,
  Sun,
  Moon,
  Building2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ContentType, 
  WorkspaceProject, 
  CONTENT_TYPE_METADATA, 
  STYLE_VIBES 
} from "./types";
import MarkdownPreview from "./components/MarkdownPreview";
import SlidesPreview from "./components/SlidesPreview";
// Converter utility to compile markdown content into styled HTML with robust spacing and web-safe fonts
const formatInline = (text: string): string => {
  let res = text;
  // Replace bold **text**
  res = res.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  // Replace inline code `code`
  res = res.replace(/`(.*?)`/g, "<code style='background-color: #f1f5f9; padding: 2px 4px; border-radius: 4px; font-family: Courier New, monospace; font-size: 10pt; color: #db2777;'>$1</code>");
  // Replace Checklists
  res = res.replace(/^\[x\]\s*/i, "<span style='font-family: Arial, sans-serif; font-size: 13pt; color: #2563eb; font-weight: bold;'>&#9745;</span> ");
  res = res.replace(/^\[ \]\s*/i, "<span style='font-family: Arial, sans-serif; font-size: 13pt; color: #64748b; font-weight: bold;'>&#9744;</span> ");
  return res;
};

const stripMarkdownAndHtml = (text: string): string => {
  if (!text) return "";
  let clean = text;
  
  // Replace HTML-like entities first
  clean = clean.replace(/&amp;/g, "&");
  clean = clean.replace(/&lt;/g, "<");
  clean = clean.replace(/&gt;/g, ">");
  clean = clean.replace(/&quot;/g, '"');
  clean = clean.replace(/&#39;/g, "'");
  clean = clean.replace(/&nbsp;/g, " ");

  // Replace checklists
  clean = clean.replace(/^\[x\]\s*/gmi, "[X] ");
  clean = clean.replace(/^\[ \]\s*/gmi, "[ ] ");

  // Custom multi-page layout formatting for notepad plain text documents
  // Convert # Page X to clear page header blocks with Ctrl+L (Form Feed \f to break pages cleanly)
  clean = clean.replace(/^\s*#+\s*Page\s*(\d+)\s*(.*)$/gmi, (match, num, titleText) => {
    const extraLabel = titleText ? ` - ${titleText.trim()}` : "";
    return `\n\f\n================================================================================\n                                    PAGE ${num}${extraLabel.toUpperCase()}\n================================================================================`;
  });

  // Track page breaks from markdown horizontal divider lines --- and format nicely
  let pageIndexCounter = 1;
  clean = clean.replace(/^\s*[-*_]{3,}\s*$/gm, () => {
    pageIndexCounter++;
    return `\n\f\n--------------------------------------------------------------------------------\n                                  [ PAGE ${pageIndexCounter} ]\n--------------------------------------------------------------------------------`;
  });
  
  // Remove markdown headers #
  clean = clean.replace(/^\s*#+\s*(.*)$/gm, "$1");
  
  // Remove markdown bold/italic tags
  clean = clean.replace(/\*\*(.*?)\*\*/g, "$1");
  clean = clean.replace(/\*(.*?)\*/g, "$1");
  clean = clean.replace(/__(.*?)__/g, "$1");
  
  // Remove code block backticks
  clean = clean.replace(/```[a-z]*\n?/gi, "");
  
  // Remove inline code backticks
  clean = clean.replace(/`(.*?)`/g, "$1");

  // Remove HTML or XML style tags completely
  clean = clean.replace(/<\/?[^>]+(>|$)/g, "");

  return clean;
};

const convertMarkdownToWordHtml = (markdown: string): string => {
  if (!markdown) return "";
  const lines = markdown.split("\n");
  let htmlResult = "";
  let inList = false;
  let inCode = false;
  let inTable = false;
  let tableRows: string[][] = [];

  const flushList = () => {
    if (inList) {
      htmlResult += "</ul>\n";
      inList = false;
    }
  };

  const flushTable = () => {
    if (inTable && tableRows.length > 0) {
      const actualRows = tableRows.filter(
        row => !row.every(cell => cell.trim().startsWith("-") || cell.trim() === "")
      );
      if (actualRows.length > 0) {
        htmlResult += "<table style='border-collapse: collapse; width: 100%; margin: 14pt 0; font-family: Arial, Helvetica, sans-serif; table-layout: auto;'>\n";
        // Header row
        htmlResult += "  <thead>\n    <tr style='background-color: #f8fafc; border-bottom: 2px solid #cbd5e1;'>\n";
        actualRows[0].forEach(cell => {
          htmlResult += `      <th style='border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-weight: bold; font-size: 11pt; font-family: Arial, Helvetica, sans-serif; line-height: 1.4; word-spacing: normal; letter-spacing: normal;'>${formatInline(cell.trim())}</th>\n`;
        });
        htmlResult += "    </tr>\n  </thead>\n  <tbody>\n";
        // Body rows
        for (let i = 1; i < actualRows.length; i++) {
          htmlResult += "    <tr style='border-bottom: 1px solid #e2e8f0;'>\n";
          actualRows[i].forEach(cell => {
            htmlResult += `      <td style='border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 10pt; font-family: Arial, Helvetica, sans-serif; line-height: 1.4; word-spacing: normal; letter-spacing: normal; white-space: normal; word-break: break-word;'>${formatInline(cell.trim())}</td>\n`;
          });
          htmlResult += "    </tr>\n";
        }
        htmlResult += "  </tbody>\n</table>\n";
      }
      tableRows = [];
      inTable = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code block
    if (trimmed.startsWith("```")) {
      if (inCode) {
        htmlResult += "</pre>\n";
        inCode = false;
      } else {
        flushList();
        flushTable();
        htmlResult += "<pre style='background-color: #f8fafc; padding: 12px; border-radius: 6px; font-family: Courier New, monospace; font-size: 10pt; border: 1px solid #cbd5e1; margin: 12pt 0; line-height: 1.4; word-spacing: normal; letter-spacing: normal; white-space: pre-wrap; word-break: break-all;'>";
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      // Escape HTML tags inside code
      htmlResult += line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "\n";
      continue;
    }

    // Tables
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      flushList();
      inTable = true;
      const cells = line.split("|").slice(1, -1);
      tableRows.push(cells);
      continue;
    } else {
      flushTable();
    }

    // Unordered lists
    const listMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      flushTable();
      if (!inList) {
        htmlResult += "<ul style='margin-top: 4pt; margin-bottom: 8pt; padding-left: 20pt; list-style-type: disc;'>\n";
        inList = true;
      }
      const itemContent = listMatch[3];
      const formatted = formatInline(itemContent);
      htmlResult += `  <li style='margin-bottom: 4pt; font-family: Arial, Helvetica, sans-serif; line-height: 1.5; text-align: left; font-size: 11pt; word-spacing: normal; letter-spacing: normal;'>${formatted}</li>\n`;
      continue;
    } else {
      flushList();
    }

    // Headers
    if (trimmed.startsWith("#")) {
      const level = trimmed.match(/^#+/)?.[0].length || 1;
      const text = trimmed.replace(/^#+\s*/, "");
      const formatted = formatInline(text);

      // Check if this describes a page header like "Page 2" or "Page 3" to force page breaks in Word
      const isPageHeader = /page\s*\d+/i.test(text);
      let pageBreakAttr = "";
      if (isPageHeader && !/page\s*1\b/i.test(text)) {
        pageBreakAttr = "page-break-before: always; mso-break-type: section-break;";
      }

      if (level === 1) {
        htmlResult += `<h1 style="font-family: Arial, Helvetica, sans-serif; font-size: 20pt; font-weight: bold; color: #1e3a8a; margin-top: 20pt; margin-bottom: 10pt; border-bottom: 1px solid #94a3b8; padding-bottom: 6pt; text-align: left; letter-spacing: normal; word-spacing: normal; line-height: 1.3; ${pageBreakAttr}">${formatted}</h1>\n`;
      } else if (level === 2) {
        htmlResult += `<h2 style="font-family: Arial, Helvetica, sans-serif; font-size: 15pt; font-weight: bold; color: #2563eb; margin-top: 16pt; margin-bottom: 8pt; text-align: left; letter-spacing: normal; word-spacing: normal; line-height: 1.3; ${pageBreakAttr}">${formatted}</h2>\n`;
      } else {
        htmlResult += `<h3 style="font-family: Arial, Helvetica, sans-serif; font-size: 12pt; font-weight: bold; color: #475569; margin-top: 12pt; margin-bottom: 6pt; text-align: left; letter-spacing: normal; word-spacing: normal; line-height: 1.3; ${pageBreakAttr}">${formatted}</h3>\n`;
      }
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const text = trimmed.replace(/^>\s*/, "");
      const formatted = formatInline(text);
      htmlResult += `<blockquote style="border-left: 3.5pt solid #2563eb; padding-left: 14pt; margin: 14pt 0; color: #475569; font-style: italic; background-color: #f8fafc; padding-top: 8pt; padding-bottom: 8pt; font-family: Arial, Helvetica, sans-serif; line-height: 1.5; text-align: left; letter-spacing: normal; word-spacing: normal;">${formatted}</blockquote>\n`;
      continue;
    }

    // Horizontal Rule - mapped to actual elegant page break in Ms Word HTML format
    if (trimmed === "---" || trimmed === "***") {
      htmlResult += "<div style='page-break-before: always; mso-break-type: section-break; margin: 18pt 0;'><hr style='border: none; border-top: 1px solid #cbd5e1;' /></div>\n";
      continue;
    }

    // Paragraph
    if (trimmed !== "") {
      const formatted = formatInline(line);
      htmlResult += `<p style="margin-top: 0; margin-bottom: 10pt; line-height: 1.5; font-family: Arial, Helvetica, sans-serif; text-align: left; font-size: 11pt; word-spacing: normal; letter-spacing: normal;">${formatted}</p>\n`;
    }
  }

  flushList();
  flushTable();

  return htmlResult;
};

export default function App() {
  // Sidebar State
  const [selectedType, setSelectedType] = React.useState<ContentType>("html-template");
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string>("saas-welcome");

  // prompt state
  const [prompt, setPrompt] = React.useState("");

  // Style vibe
  const [vibeId, setVibeId] = React.useState("modern-minimal");

  // Slide dynamic count selector
  const [slideCount, setSlideCount] = React.useState<number>(7);

  // Plain English vs Hi-Fi Technical Style Toggle for Documents
  const [isPlainEnglish, setIsPlainEnglish] = React.useState<boolean>(false);

  // Dynamic Workspace / Company Logo and Initials State
  const [companyName, setCompanyName] = React.useState<string>(() => {
    try {
      return localStorage.getItem("mccia-company-name") || "MCCIA";
    } catch {
      return "MCCIA";
    }
  });

  React.useEffect(() => {
    try {
      localStorage.setItem("mccia-company-name", companyName);
    } catch (err) {
      console.warn("Could not save company name selection", err);
    }
  }, [companyName]);

  // Helper to extract brand or company initials
  const getCompanyInitials = (name: string): string => {
    if (!name) return "CW";
    const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, "").trim();
    if (!cleaned) return "CW";
    const parts = cleaned.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase().substring(0, 2);
    }
    return cleaned.substring(0, 2).toUpperCase();
  };

  // Output generation states
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [generationProgress, setGenerationProgress] = React.useState("");
  const [generatedContent, setGeneratedContent] = React.useState<string>("");
  const [activeProjectName, setActiveProjectName] = React.useState<string>("Untitled Draft");
  const [isEditingTitle, setIsEditingTitle] = React.useState(false);
  const [tempTitle, setTempTitle] = React.useState("Untitled Draft");

  React.useEffect(() => {
    setTempTitle(activeProjectName);
  }, [activeProjectName]);

  const handleUpdateProjectTitle = (newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setIsEditingTitle(false);
      return;
    }
    setActiveProjectName(trimmed);
    
    if (currentProjectId) {
      const updated = projects.map(p => {
        if (p.id === currentProjectId) {
          return { ...p, title: trimmed };
        }
        return p;
      });
      setProjects(updated);
      localStorage.setItem("workspace_projects_db", JSON.stringify(updated));
    }
    setAlertMessage({ type: "success", msg: `Project renamed to: ${trimmed}` });
    setIsEditingTitle(false);
  };
  
  // UI preferences
  const [canvasView, setCanvasView] = React.useState<"preview" | "code">("preview");
  const [deviceViewport, setDeviceViewport] = React.useState<"desktop" | "mobile">("desktop");
  const [alertMessage, setAlertMessage] = React.useState<{ type: "error" | "success" | "info"; msg: string } | null>(null);
  const [isCopied, setIsCopied] = React.useState(false);

  // Theme Dark Mode State & Sync
  const [darkMode, setDarkMode] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem("mccia-dark-mode") === "true";
    } catch {
      return false;
    }
  });

  React.useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("mccia-dark-mode", String(darkMode));
    } catch (err) {
      console.warn("Could not save dark mode selection", err);
    }
  }, [darkMode]);

  // Saved Workspace Projects (Local Storage caching)
  const [projects, setProjects] = React.useState<WorkspaceProject[]>([]);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [currentProjectId, setCurrentProjectId] = React.useState<string | null>(null);

  // Initialize and load default prompts / projects
  React.useEffect(() => {
    // 1. Set default prompt based on starting template
    const defaultMeta = CONTENT_TYPE_METADATA[selectedType];
    const defaultPres = defaultMeta?.templates.find(t => t.id === selectedTemplateId) || defaultMeta?.templates[0];
    if (defaultPres) {
      setPrompt(defaultPres.defaultPrompt);
    }

    // 2. Load projects from LocalStorage
    try {
      const cached = localStorage.getItem("workspace_projects_db");
      if (cached) {
        setProjects(JSON.parse(cached));
      }
    } catch (err) {
      console.warn("Could not read projects from localStorage", err);
    }
  }, [selectedType, selectedTemplateId]);

  // Dynamically extract slide count from prompt of type slide to sync UI in real time
  React.useEffect(() => {
    if (selectedType === "slide" && prompt) {
      const sizeMatch = prompt.match(/(?:size|count|with|generate|of)\s*(\d+)/i);
      const leadingMatch = prompt.match(/^(\d+)\s*slides/i);
      const trailingMatch = prompt.match(/(\d+)\s*(?:slides|page|cards|deck)/i);
      let parsedNum: number | null = null;
      if (sizeMatch && sizeMatch[1]) {
        parsedNum = parseInt(sizeMatch[1], 10);
      } else if (leadingMatch && leadingMatch[1]) {
        parsedNum = parseInt(leadingMatch[1], 10);
      } else if (trailingMatch && trailingMatch[1]) {
        parsedNum = parseInt(trailingMatch[1], 10);
      }

      if (parsedNum && parsedNum >= 1 && parsedNum <= 150) {
        setSlideCount(parsedNum);
      }
    }
  }, [prompt, selectedType]);

  // Helper template/icon mapper
  const getIcon = (name: string) => {
    switch (name) {
      case "Sparkles": return <Sparkles className="w-4 h-4" />;
      case "Mail": return <Mail className="w-4 h-4" />;
      case "ShoppingBag": return <ShoppingBag className="w-4 h-4" />;
      case "Globe": return <Globe className="w-4 h-4" />;
      case "User": return <User className="w-4 h-4" />;
      case "DollarSign": return <DollarSign className="w-4 h-4" />;
      case "Presentation": return <Presentation className="w-4 h-4" />;
      case "Tv": return <Tv className="w-4 h-4" />;
      case "TrendingUp": return <TrendingUp className="w-4 h-4" />;
      case "FileText": return <FileText className="w-4 h-4" />;
      case "Compass": return <Compass className="w-4 h-4" />;
      case "PenTool": return <PenTool className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  // Change type from Sidebar
  const handleTypeChange = (type: ContentType) => {
    setSelectedType(type);
    const presets = CONTENT_TYPE_METADATA[type].templates;
    if (presets && presets.length > 0) {
      setSelectedTemplateId(presets[0].id);
      setPrompt(presets[0].defaultPrompt);
    }
    // Wipe current selection to avoid confusing layouts
    setCurrentProjectId(null);
    setGeneratedContent("");
    setCanvasView("preview");
    setActiveProjectName("Untitled Draft");
  };

  const handlePresetSelect = (presetId: string, defaultPrompt: string) => {
    setSelectedTemplateId(presetId);
    setPrompt(defaultPrompt);
    setCurrentProjectId(null);
    setGeneratedContent("");
    setActiveProjectName("Untitled Draft");
  };

  // Trigger content generation
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGeneratedContent("");
    setAlertMessage(null);
    setGenerationProgress("Connecting to server-side Gemini gateway...");

    const progressMessages = [
      "Analyzing layout templates catalog...",
      "Generating strategic copy...",
      "Composing final source assets...",
      "Validating output integrity..."
    ];

    let progressIdx = 0;
    const progressInterval = setInterval(() => {
      if (progressIdx < progressMessages.length) {
        setGenerationProgress(progressMessages[progressIdx]);
        progressIdx++;
      }
    }, 1500);

    try {
      const activeVibe = STYLE_VIBES.find(v => v.id === vibeId)?.name || "Modern Minimalist";
      
      let response: Response | null = null;
      let data: any = null;
      let attempts = 0;
      const maxAttempts = 3;

      while (attempts < maxAttempts) {
        attempts++;
        try {
          if (attempts > 1) {
            setGenerationProgress(`Server is warming up... retrying (attempt ${attempts}/${maxAttempts})...`);
          }

          response = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: selectedType,
              prompt: prompt.trim(),
              modeDetail: activeVibe,
              slideCount: slideCount,
              isPlainEnglish: isPlainEnglish
            })
          });

          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            try {
              data = await response.json();
              break; // Success! Got a valid JSON response
            } catch {
              // Not parsing, fall through to text handler
            }
          }

          // If we reached here, the response is invalid or HTML (e.g. server booting up)
          const textFallback = await response.text().catch(() => "");
          
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 3000));
          } else {
            if (textFallback.includes("Starting Server") || textFallback.toLowerCase().includes("bad gateway") || textFallback.includes("502")) {
              throw new Error("The backend server is currently warming up. Please wait 10 seconds and try clicking 'Generate' again.");
            }
            throw new Error("The backend server returned a cold-start warning. Please wait 5 seconds and try clicking 'Generate' again.");
          }
        } catch (fetchErr: any) {
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 3000));
          } else {
            throw fetchErr;
          }
        }
      }

      clearInterval(progressInterval);

      if (!response) {
        throw new Error("Failed to reach server. Please try again after a moment.");
      }

      if (!response.ok) {
        throw new Error(data?.error || `Server responded with status ${response.status}`);
      }

      setGeneratedContent(data.content);
      
      // Auto assign standard name based on prompt
      const words = prompt.trim().split(" ");
      const newTitle = words.slice(0, 3).join(" ") + (words.length > 3 ? "..." : "");
      setActiveProjectName(newTitle);

      // Auto save to local history immediately for super high usability!
      saveNewProject(newTitle, selectedType, prompt.trim(), activeVibe, data.content);

      setAlertMessage({ type: "success", msg: "Creative content generated successfully!" });

      // Auto download in Notepad (.txt) format immediately after processing
      if (selectedType === "document") {
        setTimeout(() => {
          handleDownloadFile("notepad", data.content, newTitle);
        }, 300);
      }

    } catch (err: any) {
      clearInterval(progressInterval);
      console.error(err);
      setAlertMessage({ 
        type: "error", 
        msg: err.message || "Failed to reach backend engine. Verify API key is active." 
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Keep saved workspace projects in sink
  const saveNewProject = (
    title: string, 
    type: ContentType, 
    sourcePrompt: string, 
    vibe: string, 
    contentHtml: string
  ) => {
    const newProj: WorkspaceProject = {
      id: "proj_" + Date.now(),
      title,
      type,
      prompt: sourcePrompt,
      modeDetail: vibe,
      content: contentHtml,
      createdAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      }),
      presetId: selectedTemplateId,
      slideCount: type === "slide" ? slideCount : undefined
    };

    const updated = [newProj, ...projects];
    setProjects(updated);
    setCurrentProjectId(newProj.id);
    localStorage.setItem("workspace_projects_db", JSON.stringify(updated));
  };

  // Reload history item
  const handleLoadProject = (proj: WorkspaceProject) => {
    setCurrentProjectId(proj.id);
    setSelectedType(proj.type);
    setPrompt(proj.prompt);
    setGeneratedContent(proj.content);
    setActiveProjectName(proj.title);
    setVibeId(STYLE_VIBES.find(v => v.name === proj.modeDetail)?.id || "modern-minimal");
    if (proj.type === "slide" && proj.slideCount) {
      setSlideCount(proj.slideCount);
    }
    if (proj.presetId) {
      setSelectedTemplateId(proj.presetId);
    }
    setAlertMessage({ type: "info", msg: `Restored workspace draft: ${proj.title}` });
  };

  // Delete project
  const handleDeleteProject = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const filtered = projects.filter(p => p.id !== id);
    setProjects(filtered);
    localStorage.setItem("workspace_projects_db", JSON.stringify(filtered));
    if (currentProjectId === id) {
      setCurrentProjectId(null);
      setGeneratedContent("");
      setActiveProjectName("Untitled Draft");
    }
    setAlertMessage({ type: "info", msg: "Session item removed from database tracker." });
  };

  // Copy code utility
  const handleCopyToClipboard = () => {
    if (!generatedContent) return;
    navigator.clipboard.writeText(generatedContent);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Real, working file downloading export system
  const handleDownloadFile = (
    forcedFormat?: "pdf" | "word" | "markdown" | "notepad",
    customContent?: string,
    customName?: string
  ) => {
    const contentToUse = customContent || generatedContent;
    if (!contentToUse) return;

    let blobType = "text/plain";
    const baseName = customName || activeProjectName;
    let filename = baseName.toLowerCase().replace(/[^a-z0-9]/g, "_");

    let finalPayload = contentToUse;

    if (selectedType === "html-template" || selectedType === "website") {
      blobType = "text/html";
      filename += ".html";
    } 
    else if (selectedType === "document") {
      // Always default to notepad (.txt) format for clean documents
      const formatRequested = forcedFormat || "notepad";

      if (formatRequested === "markdown" || formatRequested === "notepad") {
        const fileExt = formatRequested === "notepad" ? "txt" : "md";
        const mimeType = formatRequested === "notepad" ? "text/plain" : "text/markdown";
        const payloadToUse = formatRequested === "notepad" ? stripMarkdownAndHtml(contentToUse) : contentToUse;
        const blob = new Blob([payloadToUse], { type: mimeType });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.${fileExt}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        const formatLabelStr = formatRequested === "notepad" ? "Notepad Plain Text (.txt)" : "Markdown (.md)";
        setAlertMessage({ type: "success", msg: `Downloaded ${formatLabelStr} document: ${filename}.${fileExt}` });
        return;
      }

      if (formatRequested === "word") {
        const htmlContent = convertMarkdownToWordHtml(contentToUse);
        // BOM character to ensure Microsoft Word opens UTF-8 code sequences correctly
        const fullHtml = `
          <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
          <head>
            <meta charset="utf-8">
            <title>${baseName}</title>
            <!--[if gte mso 9]>
            <xml>
              <w:WordDocument>
                <w:View>Print</w:View>
                <w:Zoom>100</w:Zoom>
              </w:WordDocument>
            </xml>
            <![endif]-->
            <style>
              body {
                font-family: Arial, sans-serif;
                font-size: 11pt;
                line-height: 1.5;
                color: #334155;
              }
              h1 {
                font-size: 20pt;
                font-weight: bold;
                color: #1e3a8a;
                margin-top: 20pt;
                margin-bottom: 10pt;
                border-bottom: 2px solid #cbd5e1;
                padding-bottom: 6pt;
              }
              h2 {
                font-size: 15pt;
                font-weight: bold;
                color: #2563eb;
                margin-top: 16pt;
                margin-bottom: 8pt;
              }
              h3 {
                font-size: 12pt;
                font-weight: bold;
                color: #475569;
                margin-top: 12pt;
                margin-bottom: 6pt;
              }
              p {
                margin-bottom: 10pt;
              }
              ul, ol {
                margin-bottom: 8pt;
                padding-left: 20pt;
              }
              table {
                border-collapse: collapse;
                width: 100%;
                margin: 14pt 0;
              }
              th, td {
                border: 1px solid #cbd5e1;
                padding: 8px 10px;
              }
              blockquote {
                border-left: 4px solid #2563eb;
                padding-left: 14pt;
                margin: 14pt 0;
                color: #475569;
                background-color: #f8fafc;
              }
            </style>
          </head>
          <body>
            ${htmlContent}
          </body>
          </html>
        `;

        const blob = new Blob(['\ufeff' + fullHtml], { type: "application/msword" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.doc`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setAlertMessage({ type: "success", msg: `Downloaded MS Word Document: ${filename}.doc` });
        return;
      }

      return;
    } 
    else if (selectedType === "slide") {
      // Export slide deck as a gorgeous offline interactive viewer page!
      blobType = "text/html";
      filename += "_presentation.html";
      
      finalPayload = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Presentation: ${activeProjectName}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- AlpineJS for interactive slides -->
  <script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>
</head>
<body class="bg-slate-900 text-slate-100 font-sans min-h-screen flex flex-col items-center justify-center p-4">

  <div x-data="{ 
    slides: ${generatedContent || "[]"}, 
    active: 0,
    next() { this.active = (this.active + 1) % this.slides.length },
    prev() { this.active = (this.active - 1 + this.slides.length) % this.slides.length }
  }" class="w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl p-6 md:p-8 flex flex-col justify-between aspect-[16/9] overflow-hidden">
    
    <!-- Slidedeck metadata -->
    <div class="flex justify-between items-center text-xs font-mono text-slate-400">
      <span class="font-bold tracking-widest text-sky-500">OFFLINE SLIDES WORKSPACE</span>
      <span x-text="'Slide ' + (active + 1) + ' of ' + slides.length"></span>
    </div>

    <!-- Active slide workspace -->
    <div class="flex-1 mt-6 flex flex-col justify-center">
      
      <!-- Bullet Layout template -->
      <template x-if="slides[active].layout === 'bullets'">
        <div>
          <h2 class="text-3xl font-extrabold tracking-tight text-white border-b border-slate-800 pb-2 mb-4" x-text="slides[active].title"></h2>
          <ul class="space-y-3">
            <template x-for="(bullet, bIdx) in slides[active].bullets" :key="bIdx">
              <li class="flex items-start gap-3">
                <span class="w-6 h-6 rounded-full bg-sky-500/10 text-sky-400 flex items-center justify-center text-xs font-bold" x-text="bIdx + 1"></span>
                <span class="text-slate-200 text-base" x-text="bullet"></span>
              </li>
            </template>
          </ul>
        </div>
      </template>

      <!-- Minimal title layout -->
      <template x-if="slides[active].layout === 'title'">
        <div class="text-center">
          <p class="text-sky-400 font-mono tracking-widest text-sm uppercase mb-2" x-text="slides[active].subtitle || 'Strategy Proposal'"></p>
          <h1 class="text-4xl md:text-5xl font-black text-white" x-text="slides[active].title"></h1>
          <div class="h-1 bg-sky-500 w-16 mx-auto mt-6 rounded"></div>
        </div>
      </template>

      <!-- Stat layout -->
      <template x-if="slides[active].layout === 'stats'">
        <div>
          <h2 class="text-3xl font-extrabold tracking-tight text-center text-white mb-6" x-text="slides[active].title"></h2>
          <div class="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <template x-for="st in slides[active].stats">
              <div class="bg-slate-900 border border-slate-800 p-5 rounded-xl text-center">
                <div class="text-3xl md:text-4xl font-extrabold text-sky-400 mb-1" x-text="st.value"></div>
                <div class="text-xs text-slate-400 font-mono" x-text="st.label"></div>
              </div>
            </template>
          </div>
        </div>
      </template>

      <!-- Quote layout -->
      <template x-if="slides[active].layout === 'quote'">
        <div class="text-center px-10 relative">
          <p class="text-2xl font-serif italic text-slate-350" x-text="'“' + slides[active].quote.text + '”'"></p>
          <p class="text-sky-400 uppercase tracking-wider text-xs font-mono font-bold mt-4" x-text="'— ' + slides[active].quote.author"></p>
        </div>
      </template>

      <!-- Split layout -->
      <template x-if="slides[active].layout === 'split'">
        <div>
          <h2 class="text-2xl font-bold text-white mb-4" x-text="slides[active].title"></h2>
          <div class="grid grid-cols-2 gap-6">
            <div class="bg-slate-900/40 p-4 rounded-lg border border-slate-800">
              <span class="text-xs text-sky-400 font-bold uppercase tracking-wider block mb-2">Technical Specs</span>
              <p class="text-sm text-slate-300" x-text="slides[active].splitText.left"></p>
            </div>
            <div class="bg-slate-900/40 p-4 rounded-lg border border-slate-800">
              <span class="text-xs text-emerald-400 font-bold uppercase tracking-wider block mb-2">Commercial Focus</span>
              <p class="text-sm text-slate-300" x-text="slides[active].splitText.right"></p>
            </div>
          </div>
        </div>
      </template>

    </div>

    <!-- Navigation Footer -->
    <div class="flex items-center justify-between border-t border-slate-800/80 pt-4 mt-4">
      <p class="text-[10px] text-slate-500 font-mono">Presenting compiled deck for: ${activeProjectName}</p>
      <div class="flex items-center gap-4">
        <button @click="prev" class="px-3 py-1 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded font-bold font-mono text-xs text-slate-300 cursor-pointer">&larr; Prev</button>
        <span class="text-xs font-bold font-mono text-slate-300" x-text="(active + 1) + ' / ' + slides.length"></span>
        <button @click="next" class="px-3 py-1 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded font-bold font-mono text-xs text-slate-300 cursor-pointer">Next &rarr;</button>
      </div>
    </div>

  </div>

  <p class="text-slate-500 text-[10px] uppercase tracking-wider mt-6 font-mono text-center">Interactive PPT output exported from ${companyName} Content Workspace &bull; Use Arrow keys</p>

</body>
</html>`;
    }

    const blob = new Blob([finalPayload], { type: blobType });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setAlertMessage({ type: "success", msg: `Downloaded export file: ${filename}` });
  };

  // Match the search bar filter
  const filteredProjects = projects.filter(
    (p) => p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
           p.prompt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-indigo-150 selection:text-indigo-900 font-sans overflow-hidden border-4 border-slate-200 dark:border-slate-800 transition-colors duration-200">
      
      {/* 1. APP HEADER */}
      <header id="app-header-node" className="shrink-0 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 z-10 transition-colors duration-200">
        <div className="flex items-center gap-4">
          <div className="w-9 h-9 bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center rounded shrink-0 shadow-sm transition-colors duration-200" title={`${companyName} Corporate Workspace Icon`}>
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight uppercase text-slate-900 dark:text-white flex items-center gap-2">
              {companyName} <span className="font-light text-slate-400">Content Workspace</span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950 border border-indigo-100 dark:border-indigo-900 rounded text-indigo-700 dark:text-indigo-300 uppercase tracking-widest font-bold">
                Developer Engine
              </span>
            </h1>
          </div>
        </div>

        {/* Dynamic Status / Alerts Bar - Clean light mode style */}
        <div className="hidden sm:block">
          <AnimatePresence mode="wait">
            {alertMessage && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                onClick={() => setAlertMessage(null)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs border cursor-pointer select-none font-medium ${
                  alertMessage.type === "error" 
                    ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-350 border-red-200 dark:border-red-900/60" 
                    : alertMessage.type === "success"
                      ? "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-350 border-green-200 dark:border-green-900/60"
                      : "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-350 border-indigo-200 dark:border-indigo-900/60"
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{alertMessage.msg}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-350 transition cursor-pointer shadow-sm flex items-center justify-center outline-none"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          <div className="flex flex-col items-end">
            <span className="text-[9px] uppercase tracking-widest font-bold text-slate-400 leading-none mb-0.5">Active Project</span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 tracking-tight font-mono">
              {activeProjectName.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 24) || "FINTECH_ONBOARDING_V1"}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shadow-sm" title="kararsnahanku2002@gmail.com">
            {getCompanyInitials(companyName)}
          </div>
        </div>
      </header>

      {/* 2. MAIN SPLIT SCREEN */}
      <div className="flex-1 flex overflow-hidden">
           {/* SIDEBAR */}
        <aside id="sidebar-panel-node" className="w-72 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between overflow-y-auto transition-colors duration-200">
          
          <div className="p-4 space-y-6">
            
            {/* Category Select Block */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1 font-mono mb-4">
                Content Type
              </p>
              <nav className="space-y-1">
                {(Object.keys(CONTENT_TYPE_METADATA) as ContentType[]).map((type) => {
                  const meta = CONTENT_TYPE_METADATA[type];
                  const isActive = selectedType === type;
                  
                  // Icon picking
                  let sideIcon = <Mail className="w-4 h-4" />;
                  if (type === "website") sideIcon = <Globe className="w-4 h-4" />;
                  if (type === "slide") sideIcon = <Presentation className="w-4 h-4" />;
                  if (type === "document") sideIcon = <FileText className="w-4 h-4" />;

                  return (
                    <button
                      key={type}
                      onClick={() => handleTypeChange(type)}
                      className={`w-full flex items-center justify-between px-3 py-3 border-l-4 transition-all text-left text-xs cursor-pointer ${
                        isActive 
                          ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-l-indigo-600 dark:border-l-indigo-500 font-bold" 
                          : "border-l-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`p-1 rounded-sm transition-colors duration-200 ${isActive ? "bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300" : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"}`}>
                          {sideIcon}
                        </span>
                        <div>
                          <p className="font-bold leading-tight uppercase tracking-wider text-[11px] text-slate-700 dark:text-slate-300">{meta.shortLabel}</p>
                          <p className={`text-[10px] truncate max-w-[140px] leading-tight mt-0.5 ${isActive ? "text-indigo-500 dark:text-indigo-400 font-medium" : "text-slate-400 dark:text-slate-500"}`}>
                            {meta.label}
                          </p>
                        </div>
                      </div>
                      {isActive ? (
                        <div className="w-2 h-2 bg-indigo-600 dark:bg-indigo-400 rounded-full"></div>
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 opacity-40 dark:opacity-60" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Template Presets Selection Block */}
            <div className="border-t border-slate-150 dark:border-slate-800/80 pt-5 mt-4">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1 font-mono mb-2">
                Template Presets
              </p>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {(CONTENT_TYPE_METADATA[selectedType]?.templates || []).map((preset) => {
                  const isSelected = selectedTemplateId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => handlePresetSelect(preset.id, preset.defaultPrompt)}
                      className={`w-full text-left px-2.5 py-1.5 rounded transition text-xs flex flex-col gap-0.5 border cursor-pointer ${
                        isSelected
                          ? "bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-900"
                          : "bg-transparent border-slate-100 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide text-[9px]">
                        <Sparkles className={`w-3 h-3 ${isSelected ? "text-indigo-600 dark:text-indigo-400 animate-pulse" : "text-slate-400"}`} />
                        <span className="truncate">{preset.name}</span>
                      </div>
                      <p className="text-[9px] text-slate-400 dark:text-slate-500 truncate max-w-full">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Draft History Section */}
            {projects.length > 0 && (
              <div className="border-t border-slate-150 dark:border-slate-800/80 pt-5 mt-4">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1 font-mono mb-2">
                  Draft History
                </p>
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                  {projects.map((proj) => {
                    const isCurrent = currentProjectId === proj.id;
                    return (
                      <div
                        key={proj.id}
                        className={`group w-full flex items-center justify-between px-2 py-1 rounded transition text-xs border ${
                          isCurrent
                            ? "bg-emerald-50/50 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-350 font-bold"
                            : "bg-transparent border-slate-100 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-850"
                        }`}
                      >
                        <button
                          onClick={() => handleLoadProject(proj)}
                          className="flex-1 text-left truncate cursor-pointer"
                          title={`Load draft: ${proj.title}`}
                        >
                          <p className="font-bold text-[9px] uppercase tracking-wide truncate max-w-[160px]">{proj.title}</p>
                          <p className="text-[8px] text-slate-400 dark:text-slate-500 font-mono">
                            {proj.type.toUpperCase()} &bull; {new Date(proj.createdAt).toLocaleDateString()}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteProject(e as any, proj.id)}
                          className="p-1 opacity-0 group-hover:opacity-100 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
                          title="Delete draft"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Brand Settings Section */}
            <div className="border-t border-slate-100 dark:border-slate-800/80 pt-5 mt-4">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1 font-mono mb-2">
                Workspace Identity
              </p>
              <div className="bg-slate-50/55 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 p-3 rounded space-y-2">
                <label className="block text-[9px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Workspace/Company Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value.substring(0, 24))}
                  className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 focus:border-indigo-500 rounded px-2.5 py-1.5 focus:outline-none text-slate-800 dark:text-slate-100 font-medium"
                  placeholder="e.g. MCCIA"
                />
                <p className="text-[9px] text-slate-400 dark:text-slate-500 leading-normal">
                  Changes live workspace branding, active mobile viewports, HTML exports, and dynamic company initials in real-time.
                </p>
              </div>
            </div>

          </div>

        </aside>

        {/* 3. GENERATION CANVAS (CENTERPANEL) */}
        <main id="generation-canvas-wrapper" className="flex-1 flex flex-col bg-slate-100 dark:bg-slate-950 overflow-hidden relative">
          
          {/* Active Worksite Name Details */}
          <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-200">
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  {isEditingTitle ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={tempTitle}
                        onChange={(e) => setTempTitle(e.target.value.substring(0, 48))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleUpdateProjectTitle(tempTitle);
                          } else if (e.key === "Escape") {
                            setIsEditingTitle(false);
                            setTempTitle(activeProjectName);
                          }
                        }}
                        className="text-xs bg-slate-50 dark:bg-slate-950 border border-indigo-500/80 rounded px-2 py-1 focus:outline-none text-slate-800 dark:text-slate-100 font-bold max-w-[220px]"
                        autoFocus
                      />
                      <button
                        onClick={() => handleUpdateProjectTitle(tempTitle)}
                        className="p-1 text-emerald-600 dark:text-emerald-450 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition cursor-pointer"
                        title="Save Title"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingTitle(false);
                          setTempTitle(activeProjectName);
                        }}
                        className="p-1 text-rose-600 dark:text-rose-450 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => setIsEditingTitle(true)} title="Click to rename project title">
                      <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                        {activeProjectName}
                      </h2>
                      <Pencil className="w-3 h-3 text-slate-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition" />
                    </div>
                  )}
                  <span className="text-[9px] font-mono px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/60 rounded-sm text-indigo-700 dark:text-indigo-300 font-bold uppercase tracking-wider">
                    {selectedType === "html-template" ? "Transactional HTML" : selectedType === "website" ? "Single Page Web" : selectedType === "slide" ? "Pitch Deck" : "Analytical Doc"}
                  </span>
                </div>
                {prompt && (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5 truncate max-w-[400px]">
                    Prompt constraint: "{prompt}"
                  </p>
                )}
              </div>
            </div>

            {/* Toggle controls for Preview viewport vs Code check */}
            <div className="flex items-center gap-3">
              
              {/* HTML View modes togglers */}
              {(selectedType === "html-template" || selectedType === "website") && generatedContent && (
                <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-sm border border-slate-200 dark:border-slate-800 text-xs">
                  <button
                    onClick={() => setCanvasView("preview")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-bold transition cursor-pointer ${canvasView === "preview" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-white border border-slate-250 dark:border-slate-700 shadow-sm font-extrabold" : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium"}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>PREVIEW MODE</span>
                  </button>
                  <button
                    onClick={() => setCanvasView("code")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-bold transition cursor-pointer ${canvasView === "code" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-white border border-slate-250 dark:border-slate-700 shadow-sm font-extrabold" : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium"}`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>RAW SOURCE CODE</span>
                  </button>
                </div>
              )}

              {/* Responsive Device frames togglers */}
              {(selectedType === "html-template" || selectedType === "website") && generatedContent && canvasView === "preview" && (
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-sm border border-slate-200 dark:border-slate-800 text-xs">
                  <button
                    onClick={() => setDeviceViewport("desktop")}
                    className={`p-1.5 rounded-sm transition cursor-pointer ${deviceViewport === "desktop" ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm font-bold border border-slate-205 dark:border-slate-700" : "text-slate-450 dark:text-slate-500 hover:text-slate-650 dark:hover:text-slate-350"}`}
                    title="Desktop Preview viewport"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeviceViewport("mobile")}
                    className={`p-1.5 rounded-sm transition cursor-pointer ${deviceViewport === "mobile" ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm font-bold border border-slate-205 dark:border-slate-700" : "text-slate-450 dark:text-slate-500 hover:text-slate-650 dark:hover:text-slate-350"}`}
                    title="Mobile Viewport testing frame"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Action buttons toolbar: Download, Copy */}
              {generatedContent && (
                <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3">
                  <button
                    onClick={handleCopyToClipboard}
                    className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-755 text-slate-700 dark:text-slate-300 transition shadow-sm rounded-none cursor-pointer"
                    title="Copy response content to clipboard"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>COPY CODE</span>
                      </>
                    )}
                  </button>
                               {selectedType === "document" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleDownloadFile("word")}
                      className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-indigo-700 transition shadow-md rounded-none border border-indigo-700 cursor-pointer"
                      title="Download Document as Microsoft Word compatible .doc"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-200" />
                      <span>DOWNLOAD WORD (.DOC)</span>
                    </button>
                    <button
                      onClick={() => handleDownloadFile("notepad")}
                      className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-emerald-700 transition shadow-md rounded-none border border-emerald-700 cursor-pointer"
                      title="Download Document as Notepad compatible plain text .txt"
                    >
                      <Code2 className="w-3.5 h-3.5 text-emerald-200" />
                      <span>DOWNLOAD NOTEPAD (.TXT)</span>
                    </button>
                  </div>
                ) : (
                    <button
                      onClick={() => handleDownloadFile()}
                      className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-indigo-700 transition shadow-md rounded-none border border-indigo-700 cursor-pointer"
                      title="Download generated asset file"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>DOWNLOAD ASSET</span>
                    </button>
                  )}
                </div>
              )}

            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center">
            
            {/* If Generating: Animation display */}
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center space-y-4 max-w-sm text-center">
                <div className="relative">
                  <span className="absolute -inset-2 bg-indigo-500 opacity-20 rounded-full blur animate-ping"></span>
                  <div className="relative p-5 bg-white dark:bg-slate-900 border-2 border-indigo-600 rounded-sm flex items-center justify-center shadow-lg rotate-45 animate-pulse">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin -rotate-45" />
                  </div>
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-widest text-[11px] mt-8">Generating Creative Assets</h3>
                  <p className="text-xs text-indigo-700 dark:text-indigo-400 font-bold font-mono mt-1">{generationProgress}</p>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 max-w-xs uppercase tracking-wider leading-relaxed font-mono mt-4">
                  Using deep single prompt inference. Do not refresh.
                </p>
              </div>
            ) : generatedContent ? (
              
              /* RENDERING ACTIVE WORKSPACE CONTAINER */
              <div className="w-full h-full flex flex-col justify-stretch">
                
                {/* HTML Template and Website Design rendering in sandboxed browser viewport */}
                {(selectedType === "html-template" || selectedType === "website") && (
                  <div className="h-full flex-1 flex flex-col justify-center">
                    {canvasView === "preview" ? (
                      <div className="flex-1 flex justify-center items-center w-full min-h-[350px]">
                        <div 
                          className={`w-full h-full transition-all duration-300 flex items-center justify-center`}
                        >
                          <div 
                            className={`h-full border-4 border-slate-205 dark:border-slate-800 outline outline-offset-4 outline-slate-200 dark:outline-slate-900 rounded-none overflow-hidden shadow-sm relative bg-white dark:bg-slate-900 transition-all duration-300 ${deviceViewport === "mobile" ? "max-w-[375px] max-h-[660px]" : "w-full"}`}
                          >
                            {/* Device Chrome mockup for Mobile */}
                            {deviceViewport === "mobile" && (
                              <div className="bg-slate-100 dark:bg-slate-800 py-2 px-4 text-center border-b border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 text-[9px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
                                <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                                <span>375px &bull; {companyName} Workspace Viewport</span>
                              </div>
                            )}
                            <iframe
                              srcDoc={generatedContent}
                              title="Live Responsive Workspace Frame"
                              className="w-full h-full border-0 bg-white"
                              sandbox="allow-scripts allow-popups allow-forms"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Plain code highlight inspection editor */
                      <div className="flex-1 my-2 bg-slate-50 dark:bg-slate-900 rounded-none border-2 border-slate-200 dark:border-slate-800 p-4 overflow-hidden shadow-inner flex flex-col">
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 mb-3">
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono uppercase tracking-widest font-bold flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded bg-indigo-600 animate-pulse"></span>
                            Generated Self-Contained Source Code Raw Standard 1.0 (CSS injected)
                          </span>
                        </div>
                        <textarea
                          readOnly
                          value={generatedContent}
                          className="flex-1 bg-transparent border-0 focus:ring-0 p-1 text-[11px] text-slate-700 dark:text-slate-300 font-mono resize-none focus:outline-none leading-relaxed overflow-y-auto"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Slides deck Renderer */}
                {selectedType === "slide" && (
                  <div className="h-full flex-1">
                    <SlidesPreview content={generatedContent} />
                  </div>
                )}

                {/* Markdown document text preview */}
                {selectedType === "document" && (
                  <div className="h-full flex-1 max-w-4xl w-full mx-auto bg-white dark:bg-slate-900 p-6 md:p-10 rounded-none border-4 border-slate-200 dark:border-slate-800 overflow-y-auto shadow-sm outline outline-offset-4 outline-slate-200 dark:outline-slate-850">
                    <MarkdownPreview content={generatedContent} />
                  </div>
                )}

              </div>
            ) : (
              /* Core Starting Screen state when no content has generated */
              <div className="max-w-xl text-center space-y-8 py-12 px-6">
                <div className="flex items-center justify-center mb-6">
                  <div className="relative p-6 bg-white dark:bg-slate-900 border-2 border-dashed border-indigo-600 rounded-sm flex items-center justify-center animate-bounce rotate-45">
                    <Sparkles className="w-10 h-10 text-indigo-600 dark:text-indigo-400 -rotate-45" />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 dark:text-white font-sans uppercase font-mono tracking-widest">
                    Design & Forge Content in Real-Time
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed font-sans max-w-md mx-auto">
                    Select a preset file template category on the left, tailor the visual system blueprint style, write your raw layout request prompt, and watch the platform generate and evaluate assets instantly.
                  </p>
                </div>

                {/* Layout guides suggestions */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-none border-2 border-slate-200 dark:border-slate-800 text-left space-y-3 max-w-md mx-auto shadow-sm">
                  <h4 className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400 dark:text-slate-500 font-mono">
                    Quick Workspace Guide:
                  </h4>
                  <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-2 leading-relaxed">
                    <li className="flex items-start gap-1.5 font-sans">
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold font-mono">1.</span>
                      <span><strong>Transactional Emails</strong> generate self-contained responsive HTML bodies with gorgeous, email-friendly styles.</span>
                    </li>
                    <li className="flex items-start gap-1.5 font-sans">
                      <span className="text-indigo-650 dark:text-indigo-400 font-bold font-mono">2.</span>
                      <span><strong>Website Landers</strong> use advanced Tailwind CSS CDNs & Lucide icons for fully interactive previews in your frame.</span>
                    </li>
                    <li className="flex items-start gap-1.5 font-sans">
                      <span className="text-indigo-600 font-bold font-mono">3.</span>
                      <span><strong>PowerPoints</strong> parse clean JSON slide models to deliver dynamic slideshow carousels, thumbnail storyboards, and scripts.</span>
                    </li>
                  </ul>
                </div>

                {/* Start prompt triggers */}
                <div className="pt-2">
                  <button
                    onClick={() => {
                      const presets = CONTENT_TYPE_METADATA[selectedType];
                      if (presets) {
                        setPrompt(presets.templates[0].defaultPrompt);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-305 hover:underline transition font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Load selected template default prompt &rarr;
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* 4. NATURAL LANGUAGE PROMPT INPUT AREA (BOTTOM BLOCK) */}
          <footer id="prompt-dock-bar" className="shrink-0 p-5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-4 shadow-md z-10 transition-colors duration-200">
            
            <form onSubmit={handleGenerate} className="flex flex-col gap-3">
              
              {/* Vibe selection & fast prompt suggestions */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-none border border-slate-200 dark:border-slate-800 transition-colors duration-200">
                
                {/* Suggestions triggers badges */}
                <div className="flex items-center gap-1.5 overflow-x-auto text-[10px] flex-1">
                  <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase font-extrabold tracking-[0.15em] shrink-0 hidden sm:block">
                    ADD TAGS:
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrompt((prev) => prev.trim() + " In dark cosmic space mode.")}
                    className="px-2.5 py-1 rounded-none bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-slate-700 text-[10px] font-bold font-mono transition uppercase shrink-0 cursor-pointer shadow-sm"
                  >
                    🌌 Dark Mode
                  </button>
                </div>

                {/* Dynamic user prescribed Slide Count for PPT mode */}
                {selectedType === "slide" && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm shrink-0">
                    <span className="text-[10px] font-mono font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <Presentation className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      SLIDE DECK SIZE:
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="150"
                      value={slideCount}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setSlideCount(isNaN(val) ? 7 : Math.max(1, Math.min(150, val)));
                      }}
                      className="w-12 text-center text-xs font-bold border border-slate-200 dark:border-slate-705 p-0.5 bg-slate-50 dark:bg-slate-800 text-indigo-700 dark:text-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-sm bg-transparent outline-none"
                      title="User prescribed number of presentation slides"
                    />
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 font-bold">SLIDES</span>
                  </div>
                )}

                {/* Plain English or Technical toggle for Documents */}
                {selectedType === "document" && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm shrink-0">
                    <span className="text-[10px] font-mono font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      STYLE:
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPlainEnglish(!isPlainEnglish)}
                      className={`px-2.5 py-1 rounded-sm text-[10px] font-bold font-mono transition uppercase cursor-pointer ${
                        isPlainEnglish 
                          ? "bg-indigo-650 text-white font-extrabold shadow-sm"
                          : "bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-350"
                      }`}
                      title="Toggle style"
                    >
                      {isPlainEnglish ? "✍️ Plain English Prose" : "📊 Tech Tables & Stats"}
                    </button>
                  </div>
                )}

              </div>

              {/* Huge command prompt text input box */}
              <div className="flex gap-2 items-center bg-white dark:bg-slate-900 border-2 border-slate-205 dark:border-slate-800 hover:border-slate-300 focus-within:border-indigo-650 p-2 rounded-none transition">
                
                <span className="p-2 px-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-mono rounded-none font-extrabold uppercase shrink-0 select-none border border-indigo-100 dark:border-indigo-900/40 tracking-wider">
                  {selectedType === "html-template" ? "Email Prompt" : selectedType === "website" ? "Web Prompt" : selectedType === "slide" ? "Slides Prompt" : "Doc Prompt"}
                </span>

                <input
                  type="text"
                  placeholder={
                    selectedType === "html-template" 
                      ? "E.g., 'Welcome email narrative for newly registered SaaS users...'"
                      : selectedType === "website"
                        ? "E.g., 'Modern landing page with showcase grid...'"
                        : selectedType === "slide"
                          ? "E.g., 'Company pitch deck presentation with market statistics...'"
                          : isPlainEnglish
                            ? "E.g., 'Write a beautiful direct essay or narrative article about...' (Plain text copy)"
                            : "E.g., 'Create a full Product Requirements Document (PRD) with tables, checklists...'"
                  }
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="flex-1 bg-transparent border-0 focus:outline-none focus:ring-0 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 py-2 focus:ring-slate-100"
                />

                <div className="flex items-center gap-2">
                  
                  {prompt && (
                    <button
                      type="button"
                      onClick={() => setPrompt("")}
                      className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded transition cursor-pointer"
                      title="Clear prompt input"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isGenerating || !prompt.trim()}
                    className={`flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider rounded-none transition shadow-sm border border-indigo-700 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>GENERATING...</span>
                      </>
                    ) : (
                      <>
                        <span>FORGE MODEL</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

              </div>

            </form>

            <p className="text-[9px] text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-405 transition text-center font-mono uppercase tracking-widest leading-relaxed max-w-xl mx-auto cursor-help" title="Express router runs single-prompt templates context. Local projects cache handles session records.">
              Secure architecture &bull; Single prompt layout grid &bull; Local cache persistence engine verified
            </p>

          </footer>

        </main>

      </div>

    </div>
  );
}
