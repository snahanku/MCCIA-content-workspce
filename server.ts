import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Parse typical JSON and payload bodies
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Initialize the Google GenAI SDK as specified in gemini-api skill
const getGenAI = (): GoogleGenAI => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is not set in the environment. Free tiers or UI instructions apply.");
  }
  return new GoogleGenAI(apiKey ? { apiKey } : {
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

// Handle GET method politely with JSON error instead of custom HTML
app.get("/api/generate", (req, res) => {
  res.status(405).json({ error: "Method Not Allowed. Please use POST request." });
});

// Robust content generation wrapper that handles rate limits (429), high demand (503),
// and tries a fallback model list to ensure ultimate reliability.
async function generateWithRetryAndFallback(options: {
  ai: GoogleGenAI;
  contents: string;
  systemInstruction: string;
  responseMimeType?: string;
}) {
  const { ai, contents, systemInstruction, responseMimeType } = options;
  const models = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
  let lastError: any = null;

  for (const model of models) {
    let attempts = 0;
    const maxAttempts = 3;
    let delay = 1000;

    while (attempts < maxAttempts) {
      try {
        console.log(`[AI] Attempting content generation with model "${model}" (attempt ${attempts + 1}/${maxAttempts})...`);
        const response = await ai.models.generateContent({
          model: model,
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
            maxOutputTokens: 8192,
            ...(responseMimeType ? { responseMimeType } : {}),
          }
        });

        if (response && response.text !== undefined) {
          console.log(`[AI] Successfully generated content using model: "${model}"`);
          return response;
        }
        throw new Error("API returned an empty or undefined text response.");
      } catch (error: any) {
        attempts++;
        lastError = error;

        // Detect permanent daily quota limits or resource exhaustion of the current model
        const errorStr = (error?.message || String(error) || "").toLowerCase();
        const isPermanentQuota = 
          errorStr.includes("quota exceeded") || 
          errorStr.includes("resource_exhausted") || 
          errorStr.includes("resource exhausted") || 
          errorStr.includes("limit: 20") || 
          errorStr.includes("limit: 15") ||
          errorStr.includes("quota failure") ||
          errorStr.includes("exceeded your current quota");

        if (isPermanentQuota) {
          console.warn(`[AI][Warning] Model "${model}" hit a permanent daily quota or exhausted state. Immediately shifting to the next model.`);
          break; // Exit the while loop immediately to switch to the next fallback model
        }

        // Detect transient errors like high-congested 503, load spikes, rate-limit 429 warnings
        const isTransient = 
          error?.status === 503 || 
          error?.statusCode === 503 ||
          error?.status === 429 ||
          error?.statusCode === 429 ||
          error?.message?.includes("503") ||
          error?.message?.includes("429") ||
          error?.message?.toLowerCase().includes("high demand") ||
          error?.message?.toLowerCase().includes("temporary") ||
          error?.message?.toLowerCase().includes("unavailable") ||
          error?.message?.toLowerCase().includes("limit");

        if (isTransient && attempts < maxAttempts) {
          console.warn(`[AI][Warning] Transient error met on "${model}": "${error?.message || error}". Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
        } else {
          console.warn(`[AI][Warning] Model "${model}" failed permanently or exhausted retry attempts: "${error?.message || error}". Moving to next fallback model.`);
          break; // Switch to the next model in the fallback array
        }
      }
    }
  }

  throw lastError || new Error("All designated generative model pathways are currently busy or unavailable.");
}

// API Endpoint for content generation
app.post("/api/generate", async (req, res) => {
  try {
    const { type, prompt, modeDetail, slideCount, isPlainEnglish } = req.body || {};

    if (!prompt || !type) {
      return res.status(400).json({ error: "Missing required parameters: 'type' and 'prompt'." });
    }

    const ai = getGenAI();

    let systemInstruction = "";
    let contents = "";
    let responseMimeType: string | undefined = undefined;

    if (type === "html-template") {
      systemInstruction = `You are a world-class HTML email designer. Your task is to output a single, completely self-contained responsive HTML template based on the user's request. 
Guidelines:
- Output ONLY valid, clean, and responsive HTML code.
- Ensure the email looks stunning, highly professional, modern, and trustworthy.
- Use a contemporary aesthetic (excellent typography, soft background contrast, clear layout sections, and visually striking CTA elements).
- Use inline styles where possible or a comprehensive <style> block that translates well for modern email clients.
- Include a beautiful header, main body, clean content cards, an interactive-looking button (CTA), and a professional footer with social links and unsubscribe placeholder.
- Do NOT include any markdown code blocks like \`\`\`html or external talk. Only return the actual HTML code starting with <!DOCTYPE html> and ending with </html>. No conversational text around it.`;
      
      contents = `Generate an HTML email template for: ${prompt}. ${modeDetail ? `Category style: ${modeDetail}.` : ""}`;
    } 
    else if (type === "website") {
      systemInstruction = `You are a premium web designer and expert frontend developer. Your task is to output a single, completely self-contained responsive single-page landing website or portfolio based on the user's prompt.
Guidelines:
- Include the Tailwind CSS CDN script inside the HTML head: <script src="https://cdn.tailwindcss.com"></script>
- Include Lucide Icons CDN script in the head: <script src="https://unpkg.com/lucide@latest"></script> followed by a script that runs "lucide.createIcons();" on DOMContentLoaded.
- Include Google Fonts link for high-end typography (e.g. Outfit, Space Grotesk, Inter, or Playfair Display). Set tailwind font family using configuration or style blocks.
- Create a fully fleshed out website layout including:
  1. Header with a modern logo and functional navigation links.
  2. Eye-catching hero section with balanced contrast, premium call-to-actions, and an elegant layout.
  3. Interactive/beautiful features or services grid with custom hover animations.
  4. Engaging dynamic sections like client testimonials, interactive showcases, pricing tier cards, FAQ accordion structure, or timeline elements.
  5. Subscription form / Contact section.
  6. Footers with links and social icons.
- Ensure all sections are deeply responsive, visually dazzling, and highly detailed.
- Please write realistic copywriting. Never use "Lorem Ipsum" or generic list items. Write actual copy customized to the prompt.
- Do NOT include any markdown code blocks like \`\`\`html or commentary. Provide only the pure, single-page standalone HTML document of outstanding visual craft.`;
      
      contents = `Create a gorgeous website design for: ${prompt}. ${modeDetail ? `Target Style: ${modeDetail}.` : ""}`;
    } 
    else if (type === "slide") {
      // Intelligently parse slide count from prompt if explicitly requested, e.g. "size 12" or "12 slides"
      let promptSlides: number | null = null;
      const sizeMatch = prompt.match(/(?:size|count|with|generate|of)\s*(\d+)/i);
      const leadingMatch = prompt.match(/^(\d+)\s*slides/i);
      const trailingMatch = prompt.match(/(\d+)\s*(?:slides|page|cards|deck)/i);
      
      if (sizeMatch && sizeMatch[1]) {
        promptSlides = parseInt(sizeMatch[1], 10);
      } else if (leadingMatch && leadingMatch[1]) {
        promptSlides = parseInt(leadingMatch[1], 10);
      } else if (trailingMatch && trailingMatch[1]) {
        promptSlides = parseInt(trailingMatch[1], 10);
      }

      const targetSlides = (promptSlides && promptSlides >= 1 && promptSlides <= 150) 
        ? promptSlides 
        : (slideCount || 7);

      systemInstruction = `You are an expert slide designer and VC-level presenter. Your task is to output a structured presentation slide deck in JSON format based on the user's instructions.
Output format must be a valid JSON array, where each element represents a slide.

Each slide object MUST strictly follow this typescript schema:
{
  "title": string (the slide title),
  "subtitle": string (optional subtitle),
  "layout": "title" | "bullets" | "split" | "stats" | "quote" (visual layout style),
  "scheme": "brand" | "light" | "dark" (color theme for the slide),
  "bullets": string[] (up to 4 compelling punchy points, standard for "bullets" or "split" layouts),
  "stats": { "value": string, "label": string }[] (up to 3 key data points, required only for "stats" layout),
  "splitText": { "left": string, "right": string } (content columns, required only for "split" layout),
  "quote": { "text": string, "author": string } (block quote, required only for "quote" layout)
}

CRITICAL REQUIREMENT:
- You MUST generate EXACTLY ${targetSlides} slide elements in the output JSON array.
- NOT more and NOT less. Do not stop generating prematurely, do not hallucinate, do not summarize, and do not use ellipsis. If ${targetSlides} is requested, output exactly ${targetSlides} unique, complete, beautifully crafted slide objects of appropriate structures.
- Focus on logical presentation order (e.g. Intro/Title -> Agenda -> Problem -> Solution -> Market Opportunity -> Product Details -> Business Model -> Competitive Landscape -> Marketing Plan -> Financial Projections -> Milestones -> Team -> Q&A etc., repeating/expanding structural layout categories creatively to satisfy the requested slide length of ${targetSlides}).
- Craft professional, premium content. Do not use placeholders or lorem ipsum.
- Output ONLY valid JSON that can be parsed with JSON.parse(). DO NOT enclose the JSON inside Markdown codeblocks like \`\`\`json. Output only the pure JSON array.`;

      contents = `Create a gorgeous presentation slidedeck in standard JSON representing: ${prompt}. You must output a JSON array containing EXACTLY ${targetSlides} complete slides. Do not add markdown backticks.`;
      responseMimeType = "application/json";
    } 
    else if (type === "document") {
      // Check if user requests a specific number of pages, e.g. "page 12" or "12 pages" or "7 pages"
      const pageRegex = /(?:page\s*(\d+)|(\d+)\s*page(?:s)?)/i;
      const pageMatch = prompt.match(pageRegex);
      const reqPageNum = pageMatch ? parseInt(pageMatch[1] || pageMatch[2], 10) : null;

      let multiPageGuideline = "";
      if (reqPageNum && reqPageNum >= 10) {
        multiPageGuideline = `\n- IMPORTANT MULTI-PAGE REQUIREMENT: The user has explicitly requested a very large ${reqPageNum}-page document. Since generating an extensive multi-page document of that size directly in a single pass is not feasible, you MUST design and generate a complete, outstanding, and highly detailed "Page 1" first. It must contain complete, unique, and deeply informative real content rather than high-level summaries or empty placeholders. Include an elegant introduction, highly customized content sections for Page 1, and an outline or transition strategy for the next pages. Do not write dummy lines.`;
      } else if (reqPageNum && reqPageNum > 1 && reqPageNum < 10) {
        multiPageGuideline = `\n- IMPORTANT MULTI-PAGE REQUIREMENT: The user has explicitly requested a ${reqPageNum}-page document. Since this size is manageable within a single output, you MUST generate a comprehensive document partitioned into exactly ${reqPageNum} distinct pages. Use markdown horizontal rules (three hyphens '---') to separate each page cleanly. Each page section (labeled with '# Page 1', '# Page 2', up to '# Page ${reqPageNum}') must contain rich, informative, high-integrity, and highly detailed content customized to the topic. Do not abbreviate or finish prematurely. You must write enough content to fill each of the ${reqPageNum} pages!`;
      }

      if (isPlainEnglish) {
        systemInstruction = `You are a clear, elegant narrative writer and clear English communicator. Your task is to output a beautiful, clean draft document written entirely in simple, direct, plain English (plain text prose).
Guidelines:
- Write in simple, beautiful, coherent narrative prose. Choose easy-to-read, standard words instead of complex tech terminology, dry corporate jargon, database structures, or code.
- Absolutely DO NOT generate any lists of "hi-fi" metrics, fake percentage numbers, random statistics, structured metrics tables, HTML tags, interactive checklists, or multi-level outline numbering systems (such as 1.1, 1.2, 1.2.1, etc.).
- Use only simple markdown titles/headings and clear, natural paragraphs. Focus on maximum readability and straightforward flow.
- Provide real, complete, flowy draft copy tailored to the user's topic. Do not include conversational prefaces or wrap the main markdown sequence in unnecessary code fences.${multiPageGuideline}`;
        
        contents = `Draft a simple, highly readable plain English narrative for: ${prompt}. Write everything in standard prose paragraphs. Do not use tables, lists of random statistics or fake numbers, or complex outlines.${reqPageNum && reqPageNum >= 10 ? ` Since the request mentions a ${reqPageNum}-page document style, construct a beautiful, highly informative, and unique 'Page 1' first.` : reqPageNum ? ` Since the request mentions a ${reqPageNum}-page document style, generate a comprehensive document containing exactly ${reqPageNum} pages separated by '---'.` : ""}`;
      } else {
        systemInstruction = `You are an expert technical writer and document strategist. Your task is to output a beautifully formatted Markdown document based on the user's request.
Guidelines:
- Output clean, professional markdown content including a creative document header, title, structured tables, interactive checklist blocks, neat horizontal divider lines, informative callout alert boxes, and indented lists.
- Write deeply analytical, highly detailed copy. Provide complete, ready-to-use information without abbreviations or placeholders.
- Use advanced Markdown syntax like nested lists, code listings with syntax highlights if relevant, tables with bold headers, and bold emphasize text.
- Do NOT surround the entire output in markdown blocks, but you can use markdown syntax freely. Avoid conversational fluff at the start/end.${multiPageGuideline}`;

        contents = `Draft a comprehensive document for: ${prompt}. ${modeDetail ? `Specify layout alignment for: ${modeDetail}.` : ""}${reqPageNum && reqPageNum >= 10 ? ` Since the request mentions a ${reqPageNum}-page document style, compose a highly detailed, meaningful, and unique 'Page 1' first.` : reqPageNum ? ` Since the request mentions a ${reqPageNum}-page document style, generate a comprehensive document containing exactly ${reqPageNum} pages separated by '---'.` : ""}`;
      }
    }

    try {
      const response = await generateWithRetryAndFallback({
        ai,
        contents,
        systemInstruction,
        responseMimeType
      });

      let rawText = response.text || "";
      
      // Clean up markdown blocks if the LLM accidentally returned them
      if (type === "slide") {
        rawText = rawText.trim();
        if (rawText.startsWith("```json")) {
          rawText = rawText.substring(7, rawText.length - 3).trim();
        } else if (rawText.startsWith("```")) {
          rawText = rawText.substring(3, rawText.length - 3).trim();
        }
      } else if (type === "html-template" || type === "website") {
        rawText = rawText.trim();
        if (rawText.startsWith("```html")) {
          rawText = rawText.substring(7, rawText.length - 3).trim();
        } else if (rawText.startsWith("```")) {
          rawText = rawText.substring(3, rawText.length - 3).trim();
        }
      }

      res.json({
        type,
        prompt,
        content: rawText,
        timestamp: new Date().toISOString()
      });

    } catch (apiError: any) {
      console.error("Gemini API generation failed:", apiError);
      res.status(502).json({ 
        error: "Failed to generate content from AI. Please check that your Gemini API key is active and configured correctly.",
        details: apiError?.message || String(apiError)
      });
    }

  } catch (error: any) {
    console.error("API error handler:", error);
    res.status(500).json({ error: "Server encountered an internal error processing the generation request." });
  }
});

async function startServer() {
  // Vite middleware setup if we are in development mode
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite server in DEVELOPMENT mode...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Setting up server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Content Workspace server running happily at http://localhost:${PORT}`);
  });
}

startServer();
