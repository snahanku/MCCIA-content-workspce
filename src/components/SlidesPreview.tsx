import React from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause, 
  Maximize2, 
  Grid, 
  Tv, 
  FileText, 
  AlertCircle, 
  Copy, 
  Check, 
  RefreshCw,
  Sparkles
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SlideData } from "../types";

interface SlidesPreviewProps {
  content: string;
}

export default function SlidesPreview({ content }: SlidesPreviewProps) {
  const [slides, setSlides] = React.useState<SlideData[]>([]);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [activeSlide, setActiveSlide] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"presentation" | "grid" | "script">("presentation");
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  // Parse slides upon content arrival
  React.useEffect(() => {
    if (!content) {
      setSlides([]);
      setParseError(null);
      return;
    }

    try {
      // Clean up markdown block wraps if present
      let cleaned = content.trim();
      if (cleaned.startsWith("```json")) {
        cleaned = cleaned.substring(7, cleaned.length - 3).trim();
      } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.substring(3, cleaned.length - 3).trim();
      }

      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length > 0) {
        setSlides(parsed);
        setParseError(null);
        setActiveSlide(0);
      } else {
        throw new Error("Parsed content is not a non-empty Array of SlideData.");
      }
    } catch (err: any) {
      console.warn("Failed to parse slide deck JSON:", err);
      // Attempt generic list parse
      try {
        const fallbacks = parseFuzzySlides(content);
        setSlides(fallbacks);
        setParseError(null);
      } catch (innerErr) {
        setParseError(err.message || "Invalid presentation JSON format. Use raw feedback text instead.");
        setSlides([]);
      }
    }
  }, [content]);

  // Handle Autoplay Loop
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && slides.length > 0) {
      interval = setInterval(() => {
        setActiveSlide((prev) => (prev + 1) % slides.length);
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, slides]);

  // Key navigation listener in presentation mode
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== "presentation" || slides.length === 0) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        setActiveSlide((prev) => (prev + 1) % slides.length);
      } else if (e.key === "ArrowLeft") {
        setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);
      } else if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewMode, slides, isFullscreen]);

  // Fallback function to extract structural headers from poorly formatted strings
  const parseFuzzySlides = (text: string): SlideData[] => {
    const items = text.split(/(?=### |## |Slide \d+:?)/gi);
    const result: SlideData[] = [];

    for (const segment of items) {
      const lines = segment.split("\n").map(l => l.trim()).filter(l => l !== "");
      if (lines.length === 0) continue;

      const rawTitle = lines[0].replace(/^(###|##|Slide \d+:?)\s*/i, "");
      const bullets: string[] = [];
      let subtitle = "";

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith("-") || line.startsWith("*")) {
          bullets.push(line.replace(/^[-*]\s*/, ""));
        } else if (!subtitle && line.length < 100) {
          subtitle = line;
        }
      }

      result.push({
        title: rawTitle || "Slide Highlight",
        subtitle: subtitle || undefined,
        layout: bullets.length > 0 ? "bullets" : "title",
        scheme: result.length === 0 ? "brand" : "light",
        bullets: bullets.length > 0 ? bullets : undefined
      });
    }

    if (result.length === 0) {
      throw new Error("Could not parse slides");
    }
    return result;
  };

  const copyDeckCode = () => {
    navigator.clipboard.writeText(JSON.stringify(slides, null, 2));
    setCopiedIndex(999);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (!content) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Tv className="w-12 h-12 stroke-1 mb-3 text-slate-300 animate-pulse" />
        <p className="text-sm text-slate-500">No Keynote presentation deck generated yet.</p>
      </div>
    );
  }

  // Visual Theme mapping
  const schemeStyles = {
    brand: {
      bg: "bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-slate-800",
      title: "text-white font-extrabold tracking-tight",
      subtitle: "text-indigo-200 font-sans font-medium",
      body: "text-slate-300 font-sans",
      bulletIcon: "bg-indigo-500 text-white"
    },
    dark: {
      bg: "bg-slate-950 border border-slate-800",
      title: "text-slate-100 font-bold tracking-tight",
      subtitle: "text-slate-400 font-sans",
      body: "text-slate-300 font-sans",
      bulletIcon: "bg-slate-700 text-slate-200"
    },
    light: {
      bg: "bg-white border border-slate-200/80 shadow-inner",
      title: "text-slate-900 font-extrabold tracking-tight",
      subtitle: "text-slate-500 font-sans font-medium",
      body: "text-slate-600 font-sans",
      bulletIcon: "bg-slate-100 text-slate-800 border border-slate-200"
    }
  };

  // Helper to render customized layout panels
  const renderSlideContent = (slide: SlideData, isThumbnail = false) => {
    const style = schemeStyles[slide.scheme] || schemeStyles.light;

    const sizeClass = isThumbnail 
      ? { title: "text-[11px] leading-tight mb-0.5", sub: "text-[8px] mb-1", body: "text-[7px]", statsVal: "text-xs", statsLbl: "text-[6px]", quoteVal: "text-[8px]" }
      : { title: "text-2xl md:text-3xl lg:text-4xl leading-tight mb-2 md:mb-4", sub: "text-sm md:text-base lg:text-lg mb-4 md:mb-6", body: "text-sm md:text-base", statsVal: "text-3xl md:text-4xl lg:text-5xl font-extrabold", statsLbl: "text-xs font-mono tracking-wider text-slate-400 upper", quoteVal: "text-lg md:text-xl italic font-serif text-center px-6" };

    switch (slide.layout) {
      case "title":
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            {slide.subtitle && (
              <p className={`${style.subtitle} ${sizeClass.sub} uppercase tracking-widest`}>
                {slide.subtitle}
              </p>
            )}
            <h2 className={`${style.title} ${sizeClass.title} max-w-2xl`}>
              {slide.title}
            </h2>
            <div className={`h-1.5 w-16 bg-sky-500 rounded my-3 ${isThumbnail ? "hidden" : ""}`} />
            {!isThumbnail && (
              <p className="text-xs text-slate-400 font-mono">Presenting Helios Technologies</p>
            )}
          </div>
        );

      case "bullets":
        return (
          <div className="flex flex-col justify-center h-full p-4 md:p-8">
            <h3 className={`${style.title} ${sizeClass.title} border-b border-slate-200/20 pb-2 mb-4`}>
              {slide.title}
            </h3>
            {slide.subtitle && <p className={`${style.subtitle} ${sizeClass.sub}`}>{slide.subtitle}</p>}
            <ul className="space-y-2 md:space-y-4">
              {slide.bullets?.map((bull, idx) => (
                <li key={idx} className="flex items-start gap-2.5 md:gap-3.5">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-medium ${style.bulletIcon} mt-0.5 md:mt-1`}>
                    {idx + 1}
                  </span>
                  <p className={`${style.body} ${sizeClass.body}`}>{bull}</p>
                </li>
              ))}
            </ul>
          </div>
        );

      case "split":
        return (
          <div className="flex flex-col justify-center h-full p-4 md:p-8">
            <h3 className={`${style.title} ${sizeClass.title}`}>
              {slide.title}
            </h3>
            <div className="grid grid-cols-2 gap-4 md:gap-8 mt-2">
              <div className="space-y-2">
                <p className="text-xs uppercase text-slate-400 tracking-wider font-semibold">Strategic Outlook</p>
                <div className={`${style.body} ${sizeClass.body} p-3 rounded bg-slate-500/5 dark:bg-white/5 border border-slate-200/10`}>
                  {slide.splitText?.left || "No data provided."}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs uppercase text-slate-400 tracking-wider font-semibold">Implementation Strategy</p>
                <div className={`${style.body} ${sizeClass.body} p-3 rounded bg-slate-500/5 dark:bg-white/5 border border-slate-200/10`}>
                  {slide.splitText?.right || "No data provided."}
                </div>
              </div>
            </div>
          </div>
        );

      case "stats":
        return (
          <div className="flex flex-col justify-center h-full p-4 md:p-8">
            <h3 className={`${style.title} ${sizeClass.title} text-center mb-6`}>
              {slide.title}
            </h3>
            <div className={`grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6 mt-2 items-center`}>
              {slide.stats?.map((st, i) => (
                <div key={i} className="bg-slate-500/5 dark:bg-white/5 border border-slate-200/10 p-4 rounded-xl text-center shadow-sm">
                  <div className={`text-sky-500 ${sizeClass.statsVal} mb-1 animate-pulse`}>
                    {st.value}
                  </div>
                  <div className={`${style.body} ${sizeClass.statsLbl}`}>
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
            {slide.subtitle && (
              <p className={`${style.subtitle} ${sizeClass.sub} text-center mt-6 italic`}>
                {slide.subtitle}
              </p>
            )}
          </div>
        );

      case "quote":
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 md:p-12 relative overflow-hidden">
            <span className="absolute top-2 left-6 text-7xl font-serif text-sky-500/20 select-none">“</span>
            <p className={`${style.title} ${sizeClass.quoteVal} leading-relaxed font-serif max-w-3xl relative z-10`}>
              {slide.quote?.text || "Continuous innovation differentiates visual leaders from followers."}
            </p>
            <div className="h-0.5 w-12 bg-sky-500/40 my-4" />
            <p className={`${style.subtitle} ${sizeClass.sub} font-semibold uppercase tracking-wider`}>
              — {slide.quote?.author || "Executive Leadership"}
            </p>
            <span className="absolute bottom-2 right-6 text-7xl font-serif text-sky-500/20 select-none">”</span>
          </div>
        );

      default:
        return (
          <div className="p-4">
            <h3 className={style.title}>{slide.title}</h3>
            <p className={style.body}>Generic Slide structure</p>
          </div>
        );
    }
  };

  // Compile presentational presenter commentary script
  const generateSpeakerNotes = () => {
    return slides.map((slide, i) => {
      let speech = `For slide number ${i + 1} titled "${slide.title}":\n`;
      if (slide.subtitle) {
        speech += `I will begin by framing this under the theme of "${slide.subtitle}".\n`;
      }
      if (slide.layout === "title") {
        speech += `Welcome everyone. Today we are walking through the core pitch deck framework for this asset...`;
      } else if (slide.layout === "bullets" && slide.bullets) {
        speech += `In this section, I am going to key in on several vital points:\n` + slide.bullets.map(b => `- First, we address: "${b}"`).join("\n");
      } else if (slide.layout === "stats" && slide.stats) {
        speech += `Let's focus our attention on the critical performance and market statistics here:\n` + slide.stats.map(s => `- We boast a metric of ${s.value} which represents our current ${s.label}`).join("\n");
      } else if (slide.layout === "split" && slide.splitText) {
        speech += `Let's analyze the dual-channels here. On one side, we track "${slide.splitText.left}". Parallel to this, we strategically look at "${slide.splitText.right}".`;
      } else if (slide.layout === "quote" && slide.quote) {
        speech += `To reinforce our cultural focus, I'd like to read a quote of notes from ${slide.quote.author}: "${slide.quote.text}". This outlines our foundational ethos.`;
      }
      return { title: slide.title, script: speech };
    });
  };

  const currentSlideObj = slides[activeSlide];
  const slideStyle = currentSlideObj ? (schemeStyles[currentSlideObj.scheme] || schemeStyles.light) : schemeStyles.light;

  return (
    <div className="flex flex-col h-full bg-slate-50/50 dark:bg-slate-900/10 rounded-xl overflow-hidden">
      
      {/* Header controls toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-950 border-b border-slate-250 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <span className="p-1 px-2.5 bg-sky-500/10 text-sky-600 rounded-md font-mono text-xs font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            SlideDeck Engine
          </span>
          {slides.length > 0 && (
            <span className="text-xs font-medium text-slate-500">
              ({slides.length} slides ready)
            </span>
          )}
        </div>

        <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-lg p-0.5 text-xs">
          <button
            onClick={() => setViewMode("presentation")}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${viewMode === "presentation" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow" : "text-slate-400 hover:text-slate-600"}`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Interactive Present</span>
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${viewMode === "grid" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow" : "text-slate-400 hover:text-slate-600"}`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Thumbnails Map</span>
          </button>
          <button
            onClick={() => setViewMode("script")}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${viewMode === "script" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow" : "text-slate-400 hover:text-slate-600"}`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Speaker Script</span>
          </button>
        </div>

        {parseError && (
          <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[200px]">Fuzzy text loaded</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {slides.length > 0 && (
            <button
              onClick={copyDeckCode}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-900 text-xs font-semibold rounded-lg hover:bg-slate-200/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 transition cursor-pointer"
              title="Copy slides JSON scheme"
            >
              {copiedIndex === 999 ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-500 font-bold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Cards JSON</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main presentation canvas */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col justify-center min-h-[350px]">
        
        {slides.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400">
            <Tv className="w-12 h-12 stroke-1 text-slate-300 animate-bounce mb-3" />
            <p className="text-sm">Slide Deck JSON parsing. Loading slides sequence...</p>
          </div>
        ) : viewMode === "presentation" ? (
          <div className="flex flex-col md:flex-row gap-6 items-stretch max-w-5xl mx-auto w-full">
            
            {/* Left mini sidebar listing slide links */}
            <div className="w-full md:w-56 shrink-0 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto max-h-[120px] md:max-h-[400px] border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 md:pr-4 pb-2 md:pb-0">
              {slides.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveSlide(idx);
                    setIsPlaying(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs transition border cursor-pointer shrink-0 md:shrink w-[150px] md:w-full ${activeSlide === idx ? "bg-indigo-600/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20 font-semibold" : "bg-white dark:bg-slate-950 hover:bg-slate-100 border-slate-200/60 dark:border-slate-800 text-slate-500"}`}
                >
                  <span className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-900 border flex items-center justify-center text-[9px] shrink-0">
                    {idx + 1}
                  </span>
                  <span className="truncate">{s.title || "Slide Title"}</span>
                </button>
              ))}
            </div>

            {/* Core Slide screen frame with Page Animations */}
            <div className="flex-1 flex flex-col gap-4">
              <div className={`relative aspect-[16/9] md:aspect-[16/10] lg:aspect-[16/9] w-full rounded-xl overflow-hidden shadow-md flex flex-col justify-between p-4 md:p-6 transition-all duration-300 ${slideStyle.bg}`}>
                
                {/* Header indicators */}
                <div className="flex justify-between items-center text-[10px] font-semibold font-mono tracking-wider text-slate-500/80 uppercase">
                  <span>Helios Workspace Presentation</span>
                  <span>Slide {activeSlide + 1} of {slides.length}</span>
                </div>

                {/* Animated active slide core */}
                <div className="flex-1 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide}
                      initial={{ opacity: 0, y: 8, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.99 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="h-full"
                    >
                      {currentSlideObj && renderSlideContent(currentSlideObj)}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Bottom slide decor */}
                <div className="flex items-center justify-between text-[8px] font-mono text-slate-400 border-t border-slate-200/10 pt-2 opacity-65">
                  <span>OptimaFlow B2B Accelerator</span>
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 text-[8px]">Confidential</span>
                </div>
              </div>

              {/* Slider steps controller block */}
              <div className="flex items-center justify-between bg-white dark:bg-slate-950 p-2.5 rounded-lg bord border-slate-200/80 dark:border-slate-800">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition cursor-pointer ${isPlaying ? "bg-amber-500/10 text-amber-600 border-amber-500/20" : "bg-slate-100 hover:bg-slate-200 border-slate-300/40 text-slate-700"}`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Stop Slideshow</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Auto Play Deck (5s)</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                    className="p-1 px-2.5 rounded bg-slate-100 dark:bg-slate-900 border hover:bg-slate-200 text-slate-700 cursor-pointer text-xs flex items-center"
                    title="Previous Slide"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono font-bold text-slate-700 px-3">
                    {activeSlide + 1} / {slides.length}
                  </span>
                  <button
                    onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                    className="p-1 px-2.5 rounded bg-slate-100 dark:bg-slate-900 border hover:bg-slate-200 text-slate-700 cursor-pointer text-xs flex items-center"
                    title="Next Slide"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                  Tip: Use Left/Right Arrow or Space keys to browse slides.
                </p>
              </div>
            </div>
          </div>
        ) : viewMode === "grid" ? (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {slides.map((s, idx) => {
                const miniTheme = schemeStyles[s.scheme] || schemeStyles.light;
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setActiveSlide(idx);
                      setViewMode("presentation");
                    }}
                    className={`aspect-[16/10] w-full rounded-lg shadow border overflow-hidden p-3 cursor-pointer select-none transition group hover:shadow-md hover:scale-[1.02] border-slate-200 dark:border-slate-800 ${miniTheme.bg}`}
                  >
                    <div className="flex justify-between items-center text-[8px] font-mono text-slate-400 border-b border-slate-200/5 pb-1 mb-2">
                      <span>Card #{idx + 1} ({s.layout})</span>
                      <span className="p-0.5 bg-slate-100 dark:bg-slate-900 rounded font-bold uppercase text-[7px]" style={{ color: "#38bdf8" }}>
                        {s.scheme}
                      </span>
                    </div>
                    <div className="h-[80%] overflow-hidden">
                      {renderSlideContent(s, true)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto w-full space-y-6">
            <div className="bg-white dark:bg-slate-950 p-6 rounded-lg border border-slate-200/80 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-2 flex items-center gap-1.5 border-b pb-2 mb-4">
                <FileText className="w-4 h-4 text-sky-500" />
                AI Generated Speaker Presenter Script
              </h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                This speech outline matches each slide's bullet data exactly. Print or copy this transcription to help guide you during your live product presentation.
              </p>
              <div className="space-y-6">
                {generateSpeakerNotes().map((note, index) => (
                  <div key={index} className="p-4 rounded-lg bg-slate-50 border border-slate-200/50">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-5 h-5 rounded bg-indigo-600/10 text-indigo-700 text-xs font-bold font-mono flex items-center justify-center">
                        {index + 1}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900">{note.title}</h4>
                    </div>
                    <p className="text-xs font-sans text-slate-600 leading-relaxed pl-7 italic">
                      "{note.script}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
