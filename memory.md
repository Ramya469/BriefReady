# Project memory

## Product intent & audience

- **BriefReady**: AI-powered app that turns vague project requests into structured, editable briefs without inventing information.
- Target users: freelancers, developers, designers, writers, small agencies, student teams, solo founders.
- Core flow: paste request → AI extracts/classifies details (title, description, deliverables, features, constraints, deadlines, responsibilities, ownership, definition of done) → editable brief + client questions.
- Classification: CONFIRMED (with exact supporting quotation from the request), UNCLEAR, MISSING ("To be confirmed"). Never fabricate details.
- Extras: vague-term detection (e.g. "modern", "ASAP", "user-friendly") with explanations; prioritised client clarification questions with one-click copy.

## Brand personality & voice

- Professional, trustworthy, precise — assistant for client-facing work, not flashy.
- Voice emphasises rigor: "quote-backed confirmations", "never invent information", "to be confirmed".

## Visual design & UX direction

- SaaS-style dashboard, navy/teal/white theme.
- Large textarea + prominent "Generate Brief" CTA; original request always displayed alongside generated brief.
- Vague terms shown in an amber warning panel.
- Fully responsive; inline-editable brief fields and title.
- Utility actions: copy brief, copy questions, PDF download (print-ready), reset/new request, loading indicator, error banners.

## Decisions, constraints & rationale

- Stack: Vite + React (JSX), Tailwind CSS, lucide-react icons, `@/` path alias — per `.bolt/prompt` (global instructions not restated here).
- AI via server-side edge function supporting `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY` secrets; frontend handles missing-key case gracefully with clear messaging. Key configured via project Secrets settings (take effect without redeploy).
- Structured JSON responses from the LLM.
- No database, no auth, no storage of pasted request text (privacy by design).
- Analysis happens in memory; frontend never sees API keys.
- Edge function deployed and tested; error paths verified.
- User to provide AI provider key as secret (OPENAI_API_KEY recommended).

## Open questions & assumptions

- Full end-to-end generation not yet run with a real key — needs verification once a secret is added.
- PDF download currently via print-ready document; native PDF export is a possible future improvement.
- Example test case ("Build a modern website quickly.") should be validated against expected classification once AI is live.
- Do not store request text; assume users accept no history/persistence in v1.