# BriefReady

BriefReady turns a client's loosely worded project request into an evidence-backed, editable project brief. Its analysis engine is **rule-based, not an AI model**: local TypeScript rules inspect the text you enter, find matching phrases, and return predictable classifications. It does not call OpenAI or any other external analysis API, and it does not need an API key.

## What works

- Analyze the actual request with a local, deterministic rule engine.
- Classify recognized project types and feature phrases as confirmed only when they appear in the request. Each confirmed item includes its exact text as evidence.
- Flag terms such as "modern", "simple", "user-friendly", "attractive", "quickly", and "ASAP" with explanations and exact quotes.
- List unmentioned project decisions separately from confirmed items; generate questions prioritized High, Medium, and Low.
- Build and edit the project title, purpose, requirements, unresolved decisions, client questions, and a deliverables checklist. Copy the current brief.
- Compare a client reply locally, show quoted new details, changed choices, and unresolved items, and wait for the user to accept or reject a proposed brief update.
- Keep requests in application memory only. There is no database, browser storage, API key, or external AI service.
- Limit request and reply text to 8,000 characters and show input/server errors in the interface.

Because the engine uses explicit phrase and pattern rules rather than a language model, it can miss unusual wording and does not understand every paraphrase. Review the quotes and classifications, edit the brief, and ask the client when a decision remains unclear. The engine is not presented as an AI response.

## Run locally

Requirements:

- Node.js 18.17 or newer and npm
- Node.js 22.6 or newer to run the built-in TypeScript analysis test command

From PowerShell:

```powershell
Set-Location C:\xampp\htdocs\project
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). BriefReady works on the local Next.js server after installation and requires no API key or internet connection for analysis. (Downloading npm packages for the first installation does require a network connection.) It runs separately from XAMPP/Apache.

Checks:

```powershell
npm run lint
npm run typecheck
npm run test:analysis
npm run build
npm start
```

## Verify the sample requests

The three example buttons on the home page fill the input; click **Analyze my request** to analyze that text. The same cases are automated in `lib/ruleEngine.test.ts`, along with evidence, negation, and reply-comparison checks.

1. `I need a modern website for my bakery. People should be able to order.`
   - "website" and "People should be able to order" are recognized as explicit phrases.
   - "modern" is flagged as subjective; payment-provider and order-fulfillment decisions remain open.
2. `Build a simple portfolio website for me as soon as possible.`
   - "portfolio website" is explicitly mentioned.
   - "simple" and "as soon as possible" are flagged; the client still needs to provide a concrete delivery date.
3. `Create an online shopping website with customer login, product listings and online payments.`
   - The project type, customer login, product listings, and online payments are recognized from exact phrases.
   - The payment provider/methods and order fulfillment are not specified.

## Project map

```text
app/
  api/analyze/route.ts    Validate input and run local requirement analysis
  api/compare/route.ts    Compare a reply using local rules
  globals.css             Responsive styles
  layout.tsx              App metadata and shared document shell
  page.tsx                Home page entry
components/
  BriefReadyApp.tsx       Input, results, editable brief, and review flow
lib/
  ruleEngine.ts           Local phrase rules, questions, brief, and reply comparison
  ruleEngine.test.ts      Offline sample and workflow tests
  types.ts                Shared TypeScript response contracts
  validation.ts           Runtime validation and source-quote checks
```

## Technologies and data handling

- Next.js 14 App Router and React 18 provide the UI and local server routes.
- TypeScript defines response types and the deterministic rule engine.
- Tailwind CSS and responsive CSS style the app; Lucide React provides icons.
- No LLM, external analysis API, API key, database, analytics provider, or permanent request storage is used.
- Browser requests go only to this app's own local Next.js API routes; those routes do not make network calls.
