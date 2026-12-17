# Canvas AI — Product Engineering Assignment

**User Problem**

Content creators, designers and marketers frequently switch between multiple creative tools to generate, refine and organise visual assets. Many existing generation tools also require users to choose technical model settings before exploring their creative ideas.

**Proposed Solution**

Canvas AI offers a conversational workspace where users describe their creative intent in natural language, attach reference images and interact with an agent through clarifying questions and follow-up requests.

**Version 1 and Product Decisions**

I prioritised the core conversational experience, streaming feedback, media previews, reference attachments and conversation history. Interactive clarification questions help users communicate their preferences before a generation task is performed. The interface uses a minimal creative-studio aesthetic to reduce cognitive load and make the application approachable for first-time users.

**Technical Approach**

The application uses React and TypeScript on the frontend and Node.js with Express on the backend. The fal Agent SDK is integrated for live agent execution, while Server-Sent Events provide progressive updates. Browser localStorage enables conversation persistence without introducing a separate database.

**Trade-offs and Limitations**

During development, my fal account returned an account-lock error, preventing live generation testing. I implemented a clearly labelled demo mode to continue building and testing the complete user interaction workflow without incurring API charges. Demo outputs are simulated previews and are not presented as genuine model-generated content.

**Version 2**

The immediate next priority is verifying actual fal generation and live clarification handling. Subsequent improvements would introduce manual model selection, advanced video editing, saved creative workflows and authenticated cloud-based project storage.

**Key Learnings**

This project helped me understand agent-based interfaces, streamed responses, multimodal input handling, state management and the importance of communicating system limitations transparently. It also reinforced the value of prioritising a coherent user experience over adding unnecessary features.