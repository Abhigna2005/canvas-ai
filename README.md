# Canvas AI

Canvas AI is a conversational creative workspace designed to help users create and refine images and videos through natural-language instructions. The application integrates the fal Agent SDK and provides a simulated development mode for testing the user experience without spending API credits.

## Version 1 — Implemented prototype

- Conversational creative workspace
- Streaming agent responses
- Image and video request selection
- Media preview and save controls
- Interactive clarification interface
- Reference image attachments and URLs
- Media refinement requests
- Local conversation history
- Responsive frontend
- Error handling
- Demo and live execution modes

The above workflows can be demonstrated in demo mode. Actual fal-powered media generation and live clarification responses have not been verified because the fal account is locked.

## Version 2 — Future improvements

1. Verify live fal Agent integration: enable genuine image and video generation.
2. Improve response recovery and retry handling for interrupted generation.
3. Add manual model selection: give users more control over quality and cost.
4. Add video uploads and advanced media editing.
5. Introduce user authentication and cloud-based conversation storage.
6. Add saved creative workflows and project templates.
7. Support additional media formats, including audio and 3D.

## Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS and CSS
- Node.js
- Express
- fal Agent SDK
- Server-Sent Events
- Browser localStorage

## Architecture

The React frontend sends prompts and reference media to an Express backend. In live mode, the backend uses the fal Agent SDK to orchestrate generation and streams updates to the frontend through Server-Sent Events. In demo mode, simulated responses are returned locally without contacting external AI services.

## Installation

Install Node.js 22.22 or later.

Clone the repository and install the root dependencies.

```bash
npm install
```

Install frontend dependencies.

```bash
cd frontend
npm install
cd ..
```

## Environment variables

Create a `.env` file using `.env.example`.

```env
FAL_KEY=
AGENT_MODE=demo
PORT=8000
```

Keep the fal API key private and never commit it to GitHub.

## Running the application

Start the backend from the root directory:

```bash
npm run server
```

In a separate terminal, start the frontend:

```bash
cd frontend
npm run dev
```

Open http://localhost:5173.

## Agent Modes

### Demo Mode

Demo mode simulates generation progress, clarification questions, and media artifacts.

The returned artwork is a static sample, not an AI-generated result. Video requests return a labelled storyboard preview. Reference attachments and refinement requests demonstrate the interaction workflow without performing actual image editing.

No fal API credits are consumed.

### Live Mode

Live mode uses the fal Agent SDK for processing creative prompts, media inputs, generation requests and clarification responses.

To enable it, provide an authorised AGENT preset API key and change:

```env
AGENT_MODE=live
```

Live generation may incur model usage charges. Live execution remains unverified due to the account lock encountered during development.

## Build

```bash
cd frontend
npm run build
```

## Known Limitations

- Live fal generation has not been verified.
- Demo media is simulated.
- Pending demo questions are stored in server memory and expire when the server restarts.
- Conversation history is stored locally in the browser.
- Advanced video editing, authentication, and cloud storage are outside the current scope.
- The application is intended for local prototype testing, not unrestricted public deployment.

## Author

Abhigna V

Product Engineering Assignment — GoStudio.ai
