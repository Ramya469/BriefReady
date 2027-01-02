import { normalizeBrief } from "./normalize.js";

/**
 * Splits a request into trimmed clauses/sentences while retaining exact verbatim text.
 */
function splitSentences(text) {
  const results = [];
  const regex = /[^.!?\n;]+[.!?]?/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0].trim();
    if (!raw) continue;
    results.push(raw);
  }
  return results;
}

function findSentence(sentences, regex) {
  return sentences.find((s) => regex.test(s)) || null;
}

function findAllSentences(sentences, regex) {
  return sentences.filter((s) => regex.test(s));
}

function matchVerbatim(text, regex) {
  const m = text.match(regex);
  return m ? m[0].trim() : null;
}

function cleanQuote(str) {
  return str.replace(/^[\s"'“”]+|[\s"'“”]+$/g, "").trim();
}

const VAGUE_TERM_RULES = [
  {
    pattern: /\bmodern\b/i,
    why: "“Modern” is subjective — it could mean minimal typography, dark mode, bold motion, or a specific competitor's style.",
    question: "Can you share 2–3 reference examples that capture the “modern” style you have in mind (and any styles to avoid)?",
    priority: "medium",
  },
  {
    pattern: /\bquickly\b/i,
    why: "“Quickly” does not give a calendar date, milestone schedule, or whether speed overrides scope or budget.",
    question: "What is your exact target delivery or launch date, and is it a hard deadline or flexible?",
    priority: "high",
  },
  {
    pattern: /\bASAP\b/i,
    why: "“ASAP” means today to some clients and next month to others — it hides urgency, dependencies, and rush-fee expectations.",
    question: "By what exact calendar date do you need this delivered, and is there a specific event driving the timeline?",
    priority: "high",
  },
  {
    pattern: /\bsoon\b/i,
    why: "“Soon” is open-ended and cannot be scheduled or quoted against without a specific date or window.",
    question: "When you say “soon”, what specific target date or week are you aiming for?",
    priority: "high",
  },
  {
    pattern: /\buser[- ]friendly\b/i,
    why: "“User-friendly” can mean onboarding flows, accessibility standards, fewer clicks, mobile ergonomics, or plain language.",
    question: "Who are the primary users, and are there specific usability or accessibility requirements (e.g. WCAG AA, mobile-first)?",
    priority: "medium",
  },
  {
    pattern: /\bsimple\b/i,
    why: "“Simple” often hides disagreements over page count, features, integrations, and custom design work.",
    question: "To keep scope clear, what is the exact list of pages/screens and features included in this “simple” version?",
    priority: "high",
  },
  {
    pattern: /\belegant\b/i,
    why: "“Elegant” is an aesthetic label that varies widely across industries and personal taste.",
    question: "Which visual cues, fonts, colors, or existing brand assets define “elegant” for your studio or brand?",
    priority: "low",
  },
  {
    pattern: /\bnice\b/i,
    why: "“Nice” doesn't specify layout, data visualisations, visual style, or functional depth.",
    question: "What specifically should make it feel “nice” — specific charts/metrics, layout references, or visual polish?",
    priority: "medium",
  },
  {
    pattern: /\bclean\b/i,
    why: "“Clean” describes a visual direction without defining spacing, palette, typography, or content density.",
    question: "Do you have brand guidelines or reference examples showing what “clean” means to you?",
    priority: "low",
  },
  {
    pattern: /\bprofessional\b/i,
    why: "“Professional” differs sharply between corporate, startup, editorial, and creative audiences.",
    question: "What tone and audience should the design speak to so it feels “professional” for your customers?",
    priority: "low",
  },
  {
    pattern: /\bintuitive\b/i,
    why: "“Intuitive” depends on how familiar your users already are with similar tools and workflows.",
    question: "What key user journeys need to feel effortless, and are there competitor apps your users already know?",
    priority: "medium",
  },
  {
    pattern: /\bflexible\b/i,
    why: "“Flexible” can imply configurable settings, modular architecture, CMS editing, or changing requirements mid-project.",
    question: "Which parts specifically need to be “flexible” or editable by your team after handover?",
    priority: "medium",
  },
  {
    pattern: /\bscalable\b/i,
    why: "“Scalable” has real architecture and cost implications depending on expected traffic, users, or data volume.",
    question: "What user count, traffic, or content volume do you expect in the first 6–12 months?",
    priority: "medium",
  },
  {
    pattern: /\bSEO[- ]friendly\b/i,
    why: "“SEO-friendly” can mean basic headings and meta tags, keyword research, internal linking, schema markup, or full technical audits.",
    question: "What level of SEO do you expect — target keywords supplied by you, meta titles/descriptions, internal linking, or keyword research included?",
    priority: "medium",
  },
  {
    pattern: /\bif possible\b/i,
    why: "“If possible” leaves uncertainty about whether the deadline or feature is a firm requirement or a nice-to-have.",
    question: "Is that target firm or flexible — and if something has to give, would you prioritise the deadline or the full scope?",
    priority: "high",
  },
  {
    pattern: /\baround\b/i,
    why: "“Around” signals an approximate figure — exact caps, tolerances, or currency should be confirmed before quoting.",
    question: "Is the stated figure an approximate guide or a firm upper limit / exact requirement?",
    priority: "high",
  },
  {
    pattern: /\baffordable\b|\bcheap\b|\bbudget[- ]friendly\b/i,
    why: "Cost terms are relative and mean completely different numbers for each client.",
    question: "What exact budget range or ceiling have you allocated for this project?",
    priority: "high",
  },
  {
    pattern: /\bfast\b|\blightweight\b/i,
    why: "Performance targets need measurable benchmarks (e.g. Core Web Vitals, load time, or bundle size) to verify completion.",
    question: "Do you have specific performance targets (such as load time or Lighthouse score) you want us to meet?",
    priority: "low",
  },
  {
    pattern: /\b(?:polished|sleek|stunning|attractive|beautiful)\b|(?<!would be |be )\bgreat\b(?!\s*(?:if|to\s+have))/i,
    why: "Subjective quality words are impossible to sign off on without concrete visual references or acceptance criteria.",
    question: "What reference links or specific criteria will help us agree the final result meets your quality bar?",
    priority: "medium",
  },
  {
    pattern: /\bbetter\b|\bimproved?\b|\bupgrade\b|\brefresh\b|\brevamp\b/i,
    why: "Relative improvement terms don't define what is currently broken or what measurable outcome defines success.",
    question: "What specific pain points exist today, and how will we measure that the new version is better?",
    priority: "medium",
  },
  {
    pattern: /\bhigh[- ]quality\b|\bpremium\b|\bworld[- ]class\b/i,
    why: "Quality descriptors vary by budget and industry; without examples, expectations often diverge during review.",
    question: "Could you share examples representing the quality standard you're expecting for this budget?",
    priority: "medium",
  },
  {
    pattern: /\bengaging\b|\binteractive\b|\bdynamic\b/i,
    why: "Could mean subtle hover animations, quizzes, video, calculators, or live real-time data.",
    question: "What specific interactions or animations do you want users to engage with?",
    priority: "medium",
  },
  {
    pattern: /\bminimal(?:ist)?\b/i,
    why: "“Minimal” can describe visual restraint or reduced feature scope — both affect effort differently.",
    question: "Does “minimal” refer to the visual aesthetic, a stripped-back MVP feature list, or both?",
    priority: "low",
  },
  {
    pattern: /\bfull[- ]featured\b|\bcomplete\b|\beverything\b|\brobust\b|\bcomprehensive\b/i,
    why: "Broad scope words create open-ended expectations unless every included deliverable is enumerated.",
    question: "Can we list the exact features and deliverables required for v1 so nothing important is assumed?",
    priority: "high",
  },
  {
    pattern: /\bmobile[- ]friendly\b|\bresponsive\b/i,
    why: "Usually means phone/tablet layouts, though some clients also expect native mobile features or offline support.",
    question: "Which screen sizes, devices, and browsers do we need to support and test on?",
    priority: "low",
  },
  {
    pattern: /\bautomated?\b|\bAI[- ]powered\b|\bsmart\b/i,
    why: "Automation or AI features vary wildly in complexity, data requirements, and third-party API costs.",
    question: "What exact workflow should be automated, and do you have preferred tools or API budget for it?",
    priority: "high",
  },
  {
    pattern: /\bsmall\b|\blight\b|\bbasic\b/i,
    why: "Size descriptors mask concrete counts (pages, screens, endpoints, or word count).",
    question: "Can you confirm the exact scope count (pages, screens, items, or deliverables) for this project?",
    priority: "high",
  },
  {
    pattern: /\bmaybe\b|\bprobably\b|\bpossibly\b|\beventually\b|\bmight\b/i,
    why: "Tentative phrasing makes it unclear whether an item belongs in the initial scope or a later phase.",
    question: "Should the tentative items be included in this quote, or treated as optional Phase 2 items?",
    priority: "medium",
  },
];

const FEATURE_PATTERNS = [
  { field: "Project gallery", regex: /\bgallery(?:\s+of\s+[^.,;!?]+)?/i, note: "Confirm number of items, image optimisation, filtering/categories, and lightbox behaviour." },
  { field: "Contact form", regex: /\bcontact\s+form\b/i, note: "Confirm required fields, destination email/CRM, spam protection, and auto-reply." },
  { field: "Daily tracking", regex: /\btrack(?:ing)?\s+(?:their\s+)?[^.,;!?]+/i, note: "Clarify exact units, edit/delete history, daily goals, and streak logic." },
  { field: "Reminders / notifications", regex: /\b(?:sends?\s+)?reminders?\b|\bpush\s+notifications?\b|\bemail\s+alerts?\b/i, note: "Specify scheduling rules, channels (push/email/SMS), quiet hours, and snooze behaviour." },
  { field: "Dashboard", regex: /\b(?:nice\s+)?dashboard\b/i, note: "List the exact metrics, charts, filters, and date ranges the dashboard should display." },
  { field: "User accounts & auth", regex: /\b(?:login|sign[- ]?up|auth(?:entication)?|user\s+accounts?|profiles?|roles?|permissions?)\b/i, note: "Clarify auth methods (email/password, SSO, magic link) and user role permissions." },
  { field: "Payments / checkout", regex: /\b(?:checkout|stripe|paypal|billing|subscriptions?|shopping\s+cart|e-?commerce|accept\s+payments?|online\s+payments?|payment\s+(?:gateway|processing|integration|flow))\b/i, note: "Confirm payment processor, currencies, taxes, refunds, and recurring billing needs." },
  { field: "Search & filtering", regex: /\b(?:search|filter(?:ing)?|sorting?)\b/i, note: "Define searchable fields, filter facets, and sorting options." },
  { field: "CMS / content editing", regex: /\b(?:cms|admin\s+panel|edit\s+content|manage\s+content|wordpress|webflow|shopify|notion)\b/i, note: "Confirm which content types the client needs to update independently." },
  { field: "Analytics & reporting", regex: /\b(?:analytics|reports?|reporting|metrics|google\s+analytics|tracking\s+pixels?)\b/i, note: "Specify key events, dashboards, or export formats required." },
  { field: "Booking / calendar", regex: /\b(?:booking|scheduling|appointments?|calendar\s+integration|reservation)\b/i, note: "Confirm availability rules, time zones, cancellations, and calendar sync." },
  { field: "Chat / messaging", regex: /\b(?:live\s+chat|chat\s+feature|messaging|comments?|inbox)\b/i, note: "Specify real-time requirements, moderation, file attachments, and notifications." },
  { field: "API / integrations", regex: /\b(?:api|webhook|integrat(?:e|ion|ions)|crm|zapier|slack|hubspot|salesforce|mailchimp)\b/i, note: "Confirm target third-party services, API credentials, and sync frequency." },
  { field: "Multilingual / localization", regex: /\b(?:multilingual|multi[- ]language|translat(?:e|ion)|locali[sz]ation|languages?)\b/i, note: "List required languages and confirm who provides translations." },
  { field: "Dark mode", regex: /\bdark\s+mode\b|\blight\s+and\s+dark\b/i, note: "Confirm whether dark mode follows system preference or includes a manual toggle." },
  { field: "SEO optimisation", regex: /\bSEO[- ]friendly\b|\bSEO\b/i, note: "Confirm exact SEO deliverables (keywords, meta tags, schema, sitemap, or technical audit)." },
  { field: "File uploads / exports", regex: /\b(?:upload(?:s|ing)?|export(?:s|ing)?|pdf\s+export|csv\s+export|download(?:s|able)?)\b/i, note: "Define allowed file types, size limits, storage location, and export layouts." },
];

const DELIVERABLE_PATTERNS = [
  { field: "Blog posts", regex: /\b\d+\s+blog\s+posts?(?:\s+about\s+[^.,;!?]+)?/i, note: "Confirm target audience, tone, formatting (CMS upload vs. Google Doc), images, and internal links." },
  { field: "Portfolio website", regex: /\b(?:simple\s+)?portfolio\s+website(?:\s+for\s+[^.,;!?]+)?/i, note: "Confirm total number of pages, project case studies, CMS needs, and responsive breakpoints." },
  { field: "Website", regex: /\b(?:marketing\s+|company\s+|business\s+|landing\s+|modern\s+)?(?:website|web\s+app|web\s+application|site|landing\s+page)\b/i, note: "Confirm exact page list/sitemap, responsive breakpoints, hosting, and CMS requirements." },
  { field: "Mobile app", regex: /\b(?:mobile\s+)?app\b/i, note: "Confirm whether this requires native iOS/Android builds, cross-platform code, and app store submission." },
  { field: "E-commerce store", regex: /\b(?:online\s+store|e-?commerce\s+(?:site|website|store)|shop)\b/i, note: "Confirm product count, variants, shipping rules, tax setup, and checkout provider." },
  { field: "Logo / brand identity", regex: /\b(?:logo|brand(?:ing|\s+identity)|style\s+guide|visual\s+identity)\b/i, note: "Confirm number of initial concepts, revision rounds, and required export formats (SVG, PNG, PDF)." },
  { field: "Design / mockups", regex: /\b(?:wireframes?|mockups?|prototypes?|figma\s+designs?|ui\/ux\s+design|redesign)\b/i, note: "Confirm number of screens, interactive prototype depth, and design-system deliverables." },
  { field: "Video / media assets", regex: /\b(?:\d+\s+)?(?:videos?|animations?|reels?|podcasts?|graphics?|illustrations?)\b/i, note: "Confirm duration, aspect ratios, captions, music licensing, and source file handover." },
  { field: "API / backend service", regex: /\b(?:backend|rest\s+api|graphql\s+api|database|microservice|server)\b/i, note: "Confirm endpoints, data model, authentication, documentation, and deployment target." },
  { field: "Articles / copywriting", regex: /\b(?:\d+\s+)?(?:articles?|essays?|newsletters?|emails?|pages?\s+of\s+copy|case\s+studies?)\b/i, note: "Confirm tone of voice, research depth, target reader, and delivery format." },
];

function deriveTitle(request) {
  const lowered = request.toLowerCase();
  const specific = [
    { re: /\bportfolio\s+website\s+for\s+(?:our\s+|an?\s+|the\s+)?([a-z][a-z0-9\s&-]{2,32}?)(?:[.,;!?]|$)/i, format: (m) => `${toTitle(m[1])} portfolio website` },
    { re: /\b(\d+\s+blog\s+posts?\s+about\s+[a-z][a-z0-9\s&-]{2,24}?)(?:\s+for\b|[.,;!?]|$)/i, format: (m) => toTitle(m[1]) },
    { re: /\b(\d+\s+(?:articles?|newsletters?|videos?|pages?|screens?)(?:\s+for\s+[a-z0-9\s&-]{2,24})?)/i, format: (m) => toTitle(m[1]) },
    { re: /\btrack\s+(?:their\s+)?([a-z][a-z0-9\s-]{2,26}?)(?:\s+and\b|[.,;!?]|$)/i, format: (m) => `${toTitle(m[1])} tracking app` },
    { re: /\b(?:build|create|design|develop|make)\s+(?:an?\s+|the\s+|our\s+)?(?:simple\s+|modern\s+|new\s+)?([a-z][a-z0-9\s&-]{2,34}?)(?:\s+quickly|\s+asap|\s+that\b|\s+for\b|[.,;!?]|$)/i, format: (m) => `${toTitle(m[1])} project` },
    { re: /\b(?:need|want)\s+(?:an?\s+|the\s+|our\s+)?(?:simple\s+|modern\s+|new\s+)?([a-z][a-z0-9\s&-]{2,34}?)(?:\s+that\b|\s+with\b|[.,;!?]|$)/i, format: (m) => `${toTitle(m[1])} project` },
  ];

  for (const rule of specific) {
    const m = request.match(rule.re);
    if (m && m[1]) {
      const candidate = rule.format(m).replace(/\s+/g, " ").trim();
      if (candidate.length >= 4 && candidate.length <= 56) {
        return candidate;
      }
    }
  }

  if (/\bwebsite\b|\bsite\b/.test(lowered)) return "Website project";
  if (/\bapp\b/.test(lowered)) return "App project";
  if (/\bblog\b/.test(lowered)) return "Blog content project";
  if (/\blogo\b|\bbrand/.test(lowered)) return "Branding project";
  return "Client project brief";
}

function toTitle(str) {
  const cleaned = str.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Zero-dependency rule-based/NLP analyzer that powers BriefReady as a
 * genuinely functional prototype even when no external LLM API key is set.
 * Every CONFIRMED item is backed by an exact verbatim quote from the request.
 */
export function analyzeRequestWithPrototypeEngine(request, extraMeta = {}) {
  const sentences = splitSentences(request);
  const overview = [];
  const deliverables = [];
  const features = [];
  const constraints = [];
  const deadlines = [];
  const responsibilities = [];
  const ownership = [];
  const definitionOfDone = [];
  const vagueTerms = [];
  const questions = [];

  const addQuestion = (priority, question, reason) => {
    questions.push({ priority, question, reason });
  };

  // 1. Vague terms detection
  for (const rule of VAGUE_TERM_RULES) {
    const m = request.match(rule.pattern);
    if (m) {
      const exactTerm = m[0];
      vagueTerms.push({ term: exactTerm, why: rule.why });
      addQuestion(rule.priority, rule.question, `Clarifies vague term “${exactTerm}”`);
    }
  }

  // 2. Overview
  const firstSentence = sentences[0] || request.trim();
  const hasRichGoal = /\bfor\s+(?:our|a|an|the)\s+/i.test(firstSentence) || /\blets\s+users\b/i.test(request) || /\babout\s+[a-z]/i.test(request);
  if (firstSentence) {
    const overviewSentence =
      findSentence(sentences, /\b(?:for\s+our|lets\s+users|about\s+|need\s+|want\s+|build\s+|write\s+)/i) ||
      firstSentence;
    const vagueInOverview = VAGUE_TERM_RULES.some((r) => r.pattern.test(overviewSentence));
    overview.push({
      field: hasRichGoal ? "Stated project goal" : "Requested project",
      content: hasRichGoal
        ? overviewSentence.replace(/[.!?]+$/, "")
        : `${overviewSentence.replace(/[.!?]+$/, "")} — business goal and target audience are not stated.`,
      status: hasRichGoal || !vagueInOverview ? "CONFIRMED" : "UNCLEAR",
      quote: cleanQuote(overviewSentence),
      note: hasRichGoal
        ? "Confirm primary business objective and key success metric."
        : "No business objective, target audience, or problem statement was provided.",
    });
  }

  // Target audience check
  const audienceMatch = request.match(/\b(?:for\s+(?:our\s+)?(?:gym|studio|clinic|restaurant|school|startup|team|customers|users|kids|students|beginners|developers|clients|agency|architecture\s+studio)(?:'s\s+[a-z]+)?|target(?:ed)?\s+audience\s+is\s+[^.,;!?]+)\b/i);
  if (audienceMatch) {
    overview.push({
      field: "Target context / audience",
      content: `Project context mentions: ${audienceMatch[0].trim()}`,
      status: "CONFIRMED",
      quote: audienceMatch[0].trim(),
      note: "Confirm the exact audience profile, region, and primary user goals.",
    });
  } else {
    overview.push({
      field: "Target audience",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "Specify who will use or read this deliverable and what action they should take.",
    });
    addQuestion(
      "medium",
      "Who is the target audience, and what is the #1 outcome or action you want from this project?",
      "Missing target audience & project objective"
    );
  }

  // 3. Deliverables
  let matchedDeliverable = false;
  for (const rule of DELIVERABLE_PATTERNS) {
    // Avoid duplicating "Website" if "Portfolio website" already matched
    if (rule.field === "Website" && deliverables.some((d) => d.field === "Portfolio website")) continue;
    // Skip "Website" when it's only mentioned as the destination of content (e.g. "for our gym's website")
    if (
      rule.field === "Website" &&
      deliverables.some((d) => d.field === "Blog posts" || d.field === "Articles / copywriting") &&
      /\bfor\s+(?:our|the|my|their|a)\s+(?:[a-z0-9'’]+\s+){0,2}(?:website|site)\b/i.test(request)
    ) {
      continue;
    }
    const m = request.match(rule.regex);
    if (m) {
      matchedDeliverable = true;
      const phrase = m[0].trim();
      const hasCount = /\b\d+\b/.test(phrase);
      const isVague = /\b(?:simple|modern|basic|small|quick)\b/i.test(phrase);
      deliverables.push({
        field: rule.field,
        content: hasCount
          ? `${toTitle(phrase)} (quantity explicitly stated)`
          : `${toTitle(phrase)}${isVague ? " (style/scope terms still vague)" : ""}`,
        status: isVague ? "UNCLEAR" : "CONFIRMED",
        quote: isVague ? null : phrase,
        note: rule.note,
      });
      if (!hasCount && rule.field !== "Blog posts") {
        addQuestion(
          "high",
          `What are the exact deliverables included for the ${rule.field.toLowerCase()} (e.g. number of pages, screens, or final file formats)?`,
          `Scopes ${rule.field.toLowerCase()} boundaries`
        );
      }
    }
  }

  if (!matchedDeliverable) {
    deliverables.push({
      field: "Primary deliverables",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "List the exact files, pages, screens, or outputs that must be handed over.",
    });
    addQuestion(
      "high",
      "What are the exact deliverables you expect to receive at the end of the project?",
      "Missing concrete deliverables"
    );
  }

  // 4. Features
  for (const rule of FEATURE_PATTERNS) {
    const m = request.match(rule.regex);
    if (m) {
      const phrase = m[0].trim();
      const isVague = /\b(?:nice|simple|modern|user[- ]friendly|SEO[- ]friendly)\b/i.test(phrase);
      features.push({
        field: rule.field,
        content: isVague
          ? `${rule.field} mentioned (“${phrase}”), but detailed requirements are unspecified`
          : `Includes ${phrase.toLowerCase()}`,
        status: isVague ? "UNCLEAR" : "CONFIRMED",
        quote: isVague ? null : phrase,
        note: rule.note,
      });
    }
  }

  if (features.length === 0) {
    features.push({
      field: "Required features",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "List must-have features vs. nice-to-haves (e.g. forms, integrations, accounts, analytics).",
    });
    addQuestion(
      "high",
      "Which specific features or sections are must-haves for launch, and which can wait for a later phase?",
      "Missing feature requirements"
    );
  }

  // 5. Constraints (budget, payment, platforms, word count, tech)
  const budgetSentence = findSentence(sentences, /(?:\$|€|£|₹|USD|EUR|GBP|INR|\bbudget\b)/i);
  if (budgetSentence) {
    const isApprox = /\b(?:around|approx(?:imately)?|roughly|maybe|about|up\s+to)\b/i.test(budgetSentence);
    const amountMatch = budgetSentence.match(/(?:[$€£₹]\s?[\d,]+(?:\.\d{1,2})?(?:\s?[kKmM])?|\b\d[\d,]*\s*(?:USD|EUR|GBP|INR|dollars?|euros?|pounds?|rupees?)\b)/i);
    constraints.push({
      field: "Budget",
      content: amountMatch
        ? `${isApprox ? "Approximate budget: " : "Budget stated: "}${amountMatch[0].trim()}${isApprox ? " (confirm exact cap & currency)" : ""}`
        : budgetSentence.replace(/[.!?]+$/, ""),
      status: isApprox || !amountMatch ? "UNCLEAR" : "CONFIRMED",
      quote: isApprox ? null : cleanQuote(budgetSentence),
      note: isApprox
        ? "Qualifier like “around” leaves room for ambiguity — confirm whether this is a fixed ceiling and whether taxes/third-party fees are included."
        : "Confirm currency, what costs are included (hosting, licenses, fonts, taxes), and payment schedule.",
    });
    if (isApprox) {
      addQuestion(
        "high",
        `Is the budget (${amountMatch ? amountMatch[0].trim() : "mentioned"}) a strict maximum, and does it cover hosting, domains, licenses, or stock assets?`,
        "Confirms approximate budget constraint"
      );
    }
  } else {
    constraints.push({
      field: "Budget",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "No budget or pricing model was specified.",
    });
    addQuestion(
      "high",
      "Do you have a target budget range or preferred pricing structure (fixed fee, hourly, or per-deliverable)?",
      "Missing budget constraint"
    );
  }

  const wordCountMatch = request.match(/\b(?:around\s+|about\s+|approx\.?\s*)?\d[\d,]*\s+words?(?:\s+each)?\b/i);
  if (wordCountMatch) {
    const isApprox = /\b(?:around|about|approx)\b/i.test(wordCountMatch[0]);
    constraints.push({
      field: "Length constraint",
      content: `${toTitle(wordCountMatch[0].trim())}${isApprox ? " — confirm acceptable min/max range" : ""}`,
      status: isApprox ? "UNCLEAR" : "CONFIRMED",
      quote: isApprox ? null : wordCountMatch[0].trim(),
      note: isApprox
        ? "Confirm the acceptable word-count range (e.g. 750–900 words)."
        : "Word count explicitly stated.",
    });
  }

  const platformSentence = findSentence(sentences, /\b(?:iPhone|iOS|Android|Windows|macOS|Linux|Chrome|Safari|Shopify|WordPress|Webflow|React|Next\.js|Vue|Flutter|React\s+Native)\b/i);
  if (platformSentence) {
    constraints.push({
      field: "Platform / tech target",
      content: platformSentence.replace(/[.!?]+$/, ""),
      status: "CONFIRMED",
      quote: cleanQuote(platformSentence),
      note: "Confirm minimum OS/browser versions, store accounts, or any required stack constraints.",
    });
    if (/\biPhone\b|\biOS\b|\bAndroid\b/i.test(platformSentence)) {
      addQuestion(
        "medium",
        "Are cross-platform builds (e.g. React Native / Flutter) acceptable for iOS and Android, and do you already have Apple/Google developer accounts?",
        "Clarifies mobile delivery & app store constraints"
      );
    }
  }

  // 6. Deadlines & timeline
  const deadlineSentences = findAllSentences(
    sentences,
    /\b(?:within\s+\d+\s+(?:days?|weeks?|months?)|by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[/-]\d{1,2})|before\s+(?:the\s+)?end\s+of|end\s+of\s+(?:this|next)\s+(?:week|month|quarter|year)|deadline|launch\s+(?:by|before|in|on)|first\s+draft.*needed|needed\s+within|quickly|asap|soon|urgent)\b/i
  );

  if (deadlineSentences.length > 0) {
    for (const s of deadlineSentences) {
      const hasVagueTime = /\b(?:quickly|asap|soon|urgent|if\s+possible|around|roughly|maybe)\b/i.test(s);
      const hasRelativeDate = /\b(?:within\s+\d+|next\s+month|this\s+month|next\s+week|end\s+of)\b/i.test(s);
      const isDraftOnly = /\bfirst\s+draft\b/i.test(s);
      deadlines.push({
        field: isDraftOnly ? "First draft deadline" : "Target timeline",
        content: hasVagueTime
          ? `${s.replace(/[.!?]+$/, "")} (exact calendar date / firmness not confirmed)`
          : s.replace(/[.!?]+$/, ""),
        status: hasVagueTime ? "UNCLEAR" : "CONFIRMED",
        quote: hasVagueTime ? null : cleanQuote(s),
        note: hasVagueTime
          ? "Confirm an exact calendar date and whether the deadline is hard or flexible."
          : isDraftOnly
            ? "First draft timeline stated; confirm final publication date and feedback turnaround time."
            : hasRelativeDate
              ? "Confirm the exact calendar date relative to project kick-off."
              : "Target date explicitly stated.",
      });
      if (isDraftOnly) {
        addQuestion(
          "high",
          "When is the start date for the 2-week clock, and what is the expected turnaround for client feedback and the final approved versions?",
          "Confirms exact milestones beyond the first draft"
        );
      }
    }
  } else {
    deadlines.push({
      field: "Target deadline",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "No launch date, milestone, or timeline was mentioned in the request.",
    });
    addQuestion(
      "high",
      "What is your target launch or delivery date, and are there any key milestones along the way?",
      "Missing deadline and timeline"
    );
  }

  // 7. Responsibilities (client inputs, domain/hosting, reviews, payment terms)
  const clientProvides = findSentence(sentences, /\b(?:we(?:'ll|\s+will|\s+can)?|i(?:'ll|\s+will|\s+can)?|client\s+will)\s+(?:provide|supply|send|share|give|prepare|handle)\b/i);
  if (clientProvides) {
    responsibilities.push({
      field: "Client-supplied assets",
      content: clientProvides.replace(/[.!?]+$/, ""),
      status: "CONFIRMED",
      quote: cleanQuote(clientProvides),
      note: "Confirm delivery date and format for client assets — delays here affect launch dates.",
    });
    addQuestion(
      "medium",
      "When will all client-supplied content/assets be ready and delivered?",
      "Tracks dependency on client inputs"
    );
  }

  const domainSentence = findSentence(sentences, /\b(?:domain|hosting|dns|server|registrar|set\s+up\s+the\s+domain)\b/i);
  if (domainSentence) {
    responsibilities.push({
      field: "Domain / hosting setup",
      content: domainSentence.replace(/[.!?]+$/, ""),
      status: "CONFIRMED",
      quote: cleanQuote(domainSentence),
      note: "Confirm who manages DNS/hosting access and who pays ongoing renewal or hosting fees.",
    });
    addQuestion(
      "medium",
      "Who currently holds the login credentials for the domain/hosting, and should hosting setup & ongoing maintenance be included?",
      "Clarifies technical access & maintenance responsibility"
    );
  }

  const reviewSentence = findSentence(sentences, /\b(?:review|feedback|approv(?:e|al)|revisions?|edits?)\b/i);
  if (reviewSentence) {
    responsibilities.push({
      field: "Review & feedback",
      content: reviewSentence.replace(/[.!?]+$/, ""),
      status: "CONFIRMED",
      quote: cleanQuote(reviewSentence),
      note: "Confirm number of review rounds included and expected turnaround time for feedback.",
    });
  }

  const paymentSentence = findSentence(sentences, /\b(?:payment\s+is|pay(?:ment)?\s+per|paid\s+per|hourly|fixed\s+price|retainer|deposit|milestone\s+payment|invoice)\b/i);
  if (paymentSentence) {
    const lacksRate = !/[$€£₹]\s?\d|\d+\s*(?:USD|EUR|GBP|INR)/i.test(paymentSentence);
    responsibilities.push({
      field: "Payment terms",
      content: lacksRate
        ? `${paymentSentence.replace(/[.!?]+$/, "")} (exact rate & payment timing not stated)`
        : paymentSentence.replace(/[.!?]+$/, ""),
      status: lacksRate ? "UNCLEAR" : "CONFIRMED",
      quote: lacksRate ? null : cleanQuote(paymentSentence),
      note: lacksRate
        ? "Confirm the exact rate, currency, invoice schedule, and whether a deposit is required."
        : "Confirm invoice due date and payment method.",
    });
    if (lacksRate) {
      addQuestion(
        "high",
        "What is the exact rate/fee for this payment structure, and what are the invoice terms (e.g. deposit upfront, net 14)?",
        "Clarifies unstated payment rate and terms"
      );
    }
  }

  if (responsibilities.length === 0) {
    responsibilities.push({
      field: "Client vs. builder responsibilities",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "Clarify who provides copy, photos, branding, hosting/domain access, and ongoing maintenance.",
    });
    addQuestion(
      "medium",
      "Will you provide the text, images, branding, and hosting/domain setup, or should those be included in our scope?",
      "Missing division of responsibilities"
    );
  }

  // 8. Ownership
  const ownershipSentence = findSentence(
    sentences,
    /\b(?:i\s+own|we\s+own|client\s+owns|ownership|copyright|intellectual\s+property|\bIP\b|source\s+code|full\s+rights|work[- ]for[- ]hire|licen[cs]e)\b/i
  );
  if (ownershipSentence) {
    ownership.push({
      field: "Content / IP ownership",
      content: ownershipSentence.replace(/[.!?]+$/, ""),
      status: "CONFIRMED",
      quote: cleanQuote(ownershipSentence),
      note: "Confirm whether ownership transfers on final payment and whether custom code/design files are also included.",
    });
    addQuestion(
      "low",
      "Does your ownership requirement cover only the content you supply, or also all new code, designs, and source files upon final payment?",
      "Clarifies scope of IP ownership transfer"
    );
  } else {
    ownership.push({
      field: "Content & IP ownership",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "Not stated who owns final files, code, copy, third-party assets, or portfolio display rights.",
    });
    addQuestion(
      "low",
      "Who should own the final source files/code and content upon completion, and may the work be featured in a portfolio?",
      "Missing ownership and rights agreement"
    );
  }

  // 9. Definition of Done
  const dodSentence = findSentence(
    sentences,
    /\b(?:definition\s+of\s+done|done\s+when|sign[- ]?off|final\s+approval|accepted\s+when|handover|handoff|app\s+store\s+submission|published|live\s+on)\b/i
  );
  if (dodSentence) {
    definitionOfDone.push({
      field: "Completion criteria",
      content: dodSentence.replace(/[.!?]+$/, ""),
      status: "CONFIRMED",
      quote: cleanQuote(dodSentence),
      note: "Confirm final sign-off owner, number of revision rounds, and post-launch support window.",
    });
  } else {
    definitionOfDone.push({
      field: "Definition of done",
      content: "To be confirmed",
      status: "MISSING",
      quote: null,
      note: "Specify what conditions mark the project complete (revisions, QA testing, deployment, sign-off).",
    });
    addQuestion(
      "medium",
      "What defines “done” for this project (e.g. number of revision rounds, live launch, QA sign-off, source file handover)?",
      "Missing definition of done"
    );
  }

  // Avoid duplicate questions about deadlines if already asked via vague terms
  const dedupedQuestions = [];
  const seenIntent = new Set();
  for (const q of questions) {
    const key = q.question.toLowerCase().replace(/[^a-z0-9]+/g, " ").slice(0, 48);
    if (seenIntent.has(key)) continue;
    if (seenIntent.has("deadline-asked") && /target (delivery|launch) date/.test(q.question.toLowerCase())) continue;
    if (/target (delivery|launch) date/.test(q.question.toLowerCase())) seenIntent.add("deadline-asked");
    seenIntent.add(key);
    dedupedQuestions.push(q);
  }

  const raw = {
    title: deriveTitle(request),
    overview,
    deliverables,
    features,
    constraints,
    deadlines,
    responsibilities,
    ownership,
    definitionOfDone,
    vagueTerms,
    questions: dedupedQuestions,
  };

  return normalizeBrief(raw, request, {
    engine: "prototype-nlp",
    engineLabel: "Built-in Prototype Engine",
    providerConfigured: false,
    quoteVerification: "strict",
    analysedAt: new Date().toISOString(),
    ...extraMeta,
  });
}

// Re-export match helper for sanity checks if needed
export { matchVerbatim };
