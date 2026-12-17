import { useEffect, useRef, useState } from "react";

import {
  Aperture,
  ArrowUp,
  Plus,
  MessageSquare,
  Image,
  Video,
  Sparkles,
  LoaderCircle,
  Menu,
  X,
  AlertCircle,
  Paperclip,
  Link2,
  Trash2,
  Download,
  Pencil,
  CheckCircle2,
} from "lucide-react";

import "./App.css";

type MediaType = "auto" | "image" | "video";

interface Attachment {
  name: string;
  data: string;
}

interface MediaFile {
  url: string;
  mime_type?: string;
  mimeType?: string;
}

interface Artifact {
  id: string;
  files?: MediaFile[];
}

interface Option {
  id: string;
  label?: string;
  text?: string;
}

interface Question {
  id: string;
  text?: string;
  question?: string;
  multiple?: boolean;
  allow_text?: boolean;
  options?: Option[];
}

interface PendingInput {
  id?: string;
  input_request_id?: string;
  kind?: string;
  type?: string;
  questions?: Question[];
  accepted_answers?: string[];
  request?: PendingInput;
}

interface AgentUpdate {
  mode?: string;
  responseId?: string;
  conversationId?: string;
  status: string;
  phase?: string;
  text?: string;
  artifacts?: Artifact[];
  pendingInputs?: PendingInput[];
  error?: unknown;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  status?: string;
  mode?: string;
  responseId?: string;
  artifacts?: Artifact[];
  pendingInputs?: PendingInput[];
  attachmentName?: string;
  referenceUrl?: string;
}

interface Conversation {
  id: string;
  agentId?: string;
  mode?: string;
  title: string;
  messages: Message[];
}

const HISTORY_KEY = "canvas-conversations-v2";

const suggestions = [
  {
    title: "Product photography",
    description: "Create studio-quality product visuals.",
    prompt:
      "Create a photograph of a white ceramic mug with soft natural lighting.",
    icon: Image,
    type: "image" as MediaType,
  },
  {
    title: "Cinematic videos",
    description: "Bring creative ideas into motion.",
    prompt:
      "Create a cinematic five-second video of a sunset over the mountains.",
    icon: Video,
    type: "video" as MediaType,
  },
  {
    title: "Social media content",
    description: "Design visuals for your next campaign.",
    prompt:
      "Create a vibrant advertisement for a summer beverage.",
    icon: Sparkles,
    type: "image" as MediaType,
  },
  {
    title: "Brand concepts",
    description: "Explore new visual directions.",
    prompt:
      "Create a minimalist botanical skincare packaging concept.",
    icon: Aperture,
    type: "image" as MediaType,
  },
];

function loadHistory(): Conversation[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

async function streamRequest(
  endpoint: string,
  body: unknown,
  onUpdate: (update: AgentUpdate) => void
) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    throw new Error(
      data?.error || `Request failed (${response.status})`
    );
  }

  if (!response.body) {
    throw new Error("No response stream received.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  function processEvent(event: string) {
    for (const line of event.split("\n")) {
      if (line.startsWith("data: ")) {
        onUpdate(JSON.parse(line.slice(6)));
      }
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary: number;

      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        processEvent(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) processEvent(buffer);
  } finally {
    reader.releaseLock();
  }
}

function MediaCard({
  artifact,
  demo,
  onRefine,
}: {
  artifact: Artifact;
  demo: boolean;
  onRefine: () => void;
}) {
  return (
    <div className="media-card">
      {artifact.files?.map((file, index) => {
        const mime =
          file.mime_type ||
          file.mimeType ||
          (/\.mp4|\.webm/i.test(file.url)
            ? "video/mp4"
            : "image/jpeg");

        return (
          <div key={index}>
            {mime.startsWith("video/") ? (
              <video src={file.url} controls />
            ) : mime.startsWith("image/") ? (
              <img
                src={file.url}
                alt={demo ? "Sample creative preview" : "Generated artwork"}
                loading="lazy"
              />
            ) : (
              <p>Media file available.</p>
            )}

            <div className="media-footer">
              <span>
                {demo ? "Demo preview" : "Generated media"}
              </span>

              <div className="media-actions">
                <button onClick={onRefine}>
                  <Pencil size={17} />
                  Refine
                </button>

                <a
                  href={file.url}
                  download={`canvas-${artifact.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download size={17} />
                  Open / Save
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function QuestionCard({
  input,
  onAnswer,
  disabled,
}: {
  input: PendingInput;
  onAnswer: (id: string, answer: unknown) => void;
  disabled: boolean;
}) {
  const [selections, setSelections] =
    useState<Record<string, string[]>>({});

  const [customText, setCustomText] =
    useState<Record<string, string>>({});

  const request = input.request || input;

  const id =
    input.id ||
    input.input_request_id ||
    request.id ||
    request.input_request_id ||
    "";

  const questions = request.questions || [];
  const kind = request.kind || request.type || "";

  function toggle(question: Question, optionId: string) {
    setSelections((previous) => {
      const current = previous[question.id] || [];

      const next = question.multiple
        ? current.includes(optionId)
          ? current.filter((value) => value !== optionId)
          : [...current, optionId]
        : [optionId];

      return { ...previous, [question.id]: next };
    });
  }

  if (kind.includes("approval") || request.accepted_answers) {
    const decisions =
      request.accepted_answers || ["approve", "reject"];

    return (
      <div className="question-card">
        <h3>Approval required</h3>
        <p>Review the agent's proposed action before continuing.</p>

        <div className="question-actions">
          {decisions
            .filter((decision) =>
              ["approve", "reject"].includes(decision)
            )
            .map((decision) => (
              <button
                key={decision}
                disabled={disabled || !id}
                onClick={() =>
                  onAnswer(id, {
                    kind: "approval",
                    decision,
                  })
                }
              >
                {decision === "approve" ? "Approve" : "Reject"}
              </button>
            ))}
        </div>
      </div>
    );
  }

  if (!questions.length || !id) {
    return (
      <div className="question-card">
        <strong>Agent input required</strong>
        <p>
          This request format is not supported by the current interface.
        </p>
      </div>
    );
  }

  const valid = questions.every(
    (question) =>
      selections[question.id]?.length ||
      (
        question.allow_text &&
        customText[question.id]?.trim()
      )
  );

  return (
    <div className="question-card">
      {questions.map((question) => (
        <div key={question.id}>
          <h3>{question.text || question.question}</h3>

          <div className="question-actions">
            {question.options?.map((option) => (
              <button
                key={option.id}
                className={
                  selections[question.id]?.includes(option.id)
                    ? "selected"
                    : ""
                }
                disabled={disabled}
                onClick={() => toggle(question, option.id)}
              >
                {option.label || option.text || option.id}
              </button>
            ))}
          </div>

          {question.allow_text && (
            <input
              className="custom-answer"
              placeholder="Enter your own preference"
              value={customText[question.id] || ""}
              maxLength={2000}
              onChange={(event) =>
                setCustomText((previous) => ({
                  ...previous,
                  [question.id]: event.target.value,
                }))
              }
            />
          )}
        </div>
      ))}

      <button
        className="primary-button"
        disabled={!valid || disabled}
        onClick={() =>
          onAnswer(id, {
            kind: "answers",
            answers: questions.map((question) => ({
              question_id: question.id,
              selected_option_ids:
                selections[question.id] || [],
              ...(question.allow_text &&
              customText[question.id]?.trim()
                ? { text: customText[question.id].trim() }
                : {}),
            })),
          })
        }
      >
        Continue
      </button>
    </div>
  );
}

export default function App() {
  const [conversations, setConversations] =
    useState<Conversation[]>(loadHistory);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [mediaType, setMediaType] = useState<MediaType>("auto");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("connecting");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [attachment, setAttachment] =
    useState<Attachment | null>(null);

  const [referenceUrl, setReferenceUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);

  const [refineArtifactId, setRefineArtifactId] =
    useState<string | null>(null);

  const [notice, setNotice] = useState("");

  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeId
  );

  const messages = activeConversation?.messages || [];
  const lastMessage = messages[messages.length - 1];

  const waitingForAnswer =
    lastMessage?.status === "waiting_for_input";

  const modeMismatch =
    Boolean(activeConversation?.mode) &&
    activeConversation?.mode !== mode &&
    ["demo", "live"].includes(mode);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => setMode(data.agentMode))
      .catch(() => setMode("offline"));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(conversations)
      );
    } catch {
      setNotice("Browser storage is full. History may not be saved.");
    }
  }, [conversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: loading ? "auto" : "smooth",
    });
  }, [messages, loading]);

  function resetComposer() {
    setPrompt("");
    setAttachment(null);
    setReferenceUrl("");
    setShowUrlInput(false);
    setRefineArtifactId(null);
    setNotice("");
  }

  function newConversation() {
    if (busyRef.current) return;

    setActiveId(null);
    resetComposer();
    setMediaType("auto");
    setSidebarOpen(false);
  }

  function deleteConversation(id: string) {
    if (busyRef.current) return;

    if (!window.confirm("Delete this conversation?")) return;

    setConversations((previous) =>
      previous.filter((conversation) => conversation.id !== id)
    );

    if (activeId === id) newConversation();
  }

  function updateMessage(
    conversationId: string,
    messageId: string,
    patch: Partial<Message>,
    agentId?: string
  ) {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              ...(agentId ? { agentId } : {}),
              messages: conversation.messages.map((message) =>
                message.id === messageId
                  ? { ...message, ...patch }
                  : message
              ),
            }
          : conversation
      )
    );
  }

  async function runStream(
    endpoint: string,
    payload: unknown,
    conversationId: string,
    messageId: string
  ) {
    let finalStatus = "";

    try {
      await streamRequest(endpoint, payload, (update) => {
        finalStatus =
          update.phase === "waiting_for_input"
            ? "waiting_for_input"
            : update.status;

        const detail =
          typeof update.error === "string"
            ? update.error
            : update.error
              ? JSON.stringify(update.error)
              : "";

        updateMessage(
          conversationId,
          messageId,
          {
            status: finalStatus,
            mode: update.mode,
            ...(update.responseId
              ? { responseId: update.responseId }
              : {}),
            text:
              update.status === "failed"
                ? detail || "The agent could not finish your request."
                : update.text ||
                  (finalStatus === "waiting_for_input"
                    ? "The agent needs more information."
                    : "Processing your request..."),
            ...(update.artifacts
              ? { artifacts: update.artifacts }
              : {}),
            pendingInputs: update.pendingInputs || [],
          },
          update.conversationId
        );
      });

      if (["", "queued", "in_progress"].includes(finalStatus)) {
        updateMessage(conversationId, messageId, {
          status: "failed",
          text: "The connection ended before the task completed.",
        });
      }
    } catch (error) {
      updateMessage(conversationId, messageId, {
        status: "failed",
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      });
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }

  async function sendMessage() {
    const text = prompt.trim();

    if (
      !text ||
      busyRef.current ||
      waitingForAnswer ||
      modeMismatch
    ) return;

    if (!["demo", "live"].includes(mode)) {
      setNotice("Start the backend before sending a request.");
      return;
    }

    if (referenceUrl.trim()) {
      try {
        const url = new URL(referenceUrl.trim());
        if (url.protocol !== "https:") throw new Error();
      } catch {
        setNotice("Use a valid public HTTPS image URL.");
        return;
      }
    }

    const conversationId = activeId || crypto.randomUUID();
    const messageId = crypto.randomUUID();

    const payload = {
      prompt: text,
      conversationId: activeConversation?.agentId,
      mediaType,
      referenceUrl: referenceUrl.trim() || undefined,
      attachment: attachment || undefined,
      artifactId: refineArtifactId || undefined,
    };

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text,
      attachmentName: attachment?.name,
      referenceUrl: referenceUrl || undefined,
    };

    const assistantMessage: Message = {
      id: messageId,
      role: "assistant",
      text: "Preparing your creative request...",
      status: "queued",
      mode,
    };

    busyRef.current = true;
    setLoading(true);
    setActiveId(conversationId);
    resetComposer();

    setConversations((previous) => {
      if (previous.some((item) => item.id === conversationId)) {
        return previous.map((item) =>
          item.id === conversationId
            ? {
                ...item,
                messages: [
                  ...item.messages,
                  userMessage,
                  assistantMessage,
                ],
              }
            : item
        );
      }

      return [
        {
          id: conversationId,
          title: text.slice(0, 40),
          mode,
          messages: [userMessage, assistantMessage],
        },
        ...previous,
      ];
    });

    await runStream(
      "/api/chat",
      payload,
      conversationId,
      messageId
    );
  }

  async function answerQuestion(
    message: Message,
    inputRequestId: string,
    answer: unknown
  ) {
    if (
      !activeId ||
      !message.responseId ||
      busyRef.current ||
      modeMismatch
    ) return;

    busyRef.current = true;
    setLoading(true);

    updateMessage(activeId, message.id, {
      status: "in_progress",
      text: "Continuing your request...",
      pendingInputs: [],
    });

    await runStream(
      "/api/answer",
      {
        responseId: message.responseId,
        inputRequestId,
        answer,
        idempotencyKey: crypto.randomUUID(),
      },
      activeId,
      message.id
    );
  }

  function selectFile(file?: File) {
    if (!file) return;

    setNotice("");

    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
      setNotice("Please select a PNG, JPEG or WebP image.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setNotice("Please select an image smaller than 4 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setAttachment({
        name: file.name,
        data: reader.result as string,
      });
    };

    reader.onerror = () => {
      setNotice("The image could not be loaded.");
    };

    reader.readAsDataURL(file);
  }

  function refine(artifactId: string) {
    if (loading || waitingForAnswer || modeMismatch) return;

    setRefineArtifactId(artifactId);
    setPrompt("Modify the previous image: ");
  }

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
      >
        <div className="brand">
          <Aperture size={34} />
          <span>canvas.</span>

          <button
            className="mobile-close icon-button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X />
          </button>
        </div>

        <button
          className="new-chat"
          onClick={newConversation}
          disabled={loading}
        >
          <Plus size={22} />
          New conversation
        </button>

        <h3 className="history-label">Recent conversations</h3>

        <div className="history-list">
          {!conversations.length && (
            <p className="muted">
              Your conversations will appear here.
            </p>
          )}

          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`history-row ${
                conversation.id === activeId ? "active" : ""
              }`}
            >
              <button
                className="history-item"
                disabled={loading}
                onClick={() => {
                  setActiveId(conversation.id);
                  resetComposer();
                  setSidebarOpen(false);
                }}
              >
                <MessageSquare size={19} />
                <span>{conversation.title}</span>
              </button>

              <button
                className="icon-button delete-button"
                aria-label={`Delete ${conversation.title}`}
                disabled={loading}
                onClick={() => deleteConversation(conversation.id)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <Aperture size={21} />
          Canvas AI
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="header-left">
            <button
              className="mobile-menu icon-button"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu />
            </button>

            <span>
              {activeConversation?.title || "Creative workspace"}
            </span>
          </div>

          <span className={`mode-badge mode-${mode}`}>
            <span className="status-dot" />
            {mode === "demo"
              ? "Demo mode"
              : mode === "live"
                ? "Live mode"
                : mode === "offline"
                  ? "Backend offline"
                  : "Connecting"}
          </span>
        </header>

        {mode === "demo" && (
          <div className="demo-notice">
            Demo mode — simulated media previews. No API credits used.
          </div>
        )}

        {modeMismatch && (
          <div className="error-notice">
            This conversation belongs to a different agent mode.
            Start a new conversation to continue.
          </div>
        )}

        <section className="conversation-area">
          {!messages.length ? (
            <div className="welcome">
              <div className="welcome-icon">
                <Aperture size={43} strokeWidth={1.5} />
              </div>

              <h1>Make something extraordinary.</h1>

              <p className="welcome-description">
                Create images, explore ideas and refine visuals
                through a conversation.
              </p>

              <div className="suggestion-grid">
                {suggestions.map((suggestion) => {
                  const Icon = suggestion.icon;

                  return (
                    <button
                      key={suggestion.title}
                      className="suggestion-card"
                      onClick={() => {
                        setPrompt(suggestion.prompt);
                        setMediaType(suggestion.type);
                      }}
                    >
                      <div className="suggestion-icon">
                        <Icon size={25} />
                      </div>

                      <h3>{suggestion.title}</h3>
                      <p>{suggestion.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`message-row ${message.role}`}
                >
                  {message.role === "assistant" && (
                    <div className="agent-avatar">
                      <Aperture size={24} />
                    </div>
                  )}

                  <div className="message-content">
                    {message.role === "assistant" && (
                      <div className="agent-name">
                        Canvas AI
                        {message.mode === "demo" && (
                          <span className="small-badge">Demo</span>
                        )}
                      </div>
                    )}

                    <div
                      className={`message-bubble ${
                        message.status === "failed"
                          ? "error-message"
                          : ""
                      }`}
                    >
                      {message.text}

                      {message.attachmentName && (
                        <div className="attachment-label">
                          <Paperclip size={17} />
                          {message.attachmentName}
                        </div>
                      )}

                      {message.referenceUrl && (
                        <div className="attachment-label">
                          <Link2 size={17} />
                          Reference URL attached
                        </div>
                      )}
                    </div>

                    {["queued", "in_progress"].includes(
                      message.status || ""
                    ) && (
                      <div className="progress-card">
                        <LoaderCircle
                          size={21}
                          className={loading ? "spinner" : ""}
                        />

                        {loading
                          ? "Processing your request..."
                          : "Previous request interrupted."}
                      </div>
                    )}

                    {message.status === "failed" && (
                      <div className="error-notice">
                        <AlertCircle size={19} />
                        Request failed. You can start a new
                        conversation or submit another prompt.
                      </div>
                    )}

                    {message.status === "waiting_for_input" &&
                      message.id === lastMessage?.id &&
                      message.pendingInputs?.map((input, index) => (
                        <QuestionCard
                          key={input.id || input.input_request_id || index}
                          input={input}
                          disabled={loading || modeMismatch}
                          onAnswer={(id, answer) =>
                            void answerQuestion(message, id, answer)
                          }
                        />
                      ))}

                    {message.artifacts?.map((artifact) => (
                      <MediaCard
                        key={artifact.id}
                        artifact={artifact}
                        demo={message.mode === "demo"}
                        onRefine={() => refine(artifact.id)}
                      />
                    ))}

                    {message.status === "completed" && (
                      <div className="complete-label">
                        <CheckCircle2 size={17} />
                        Completed
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div ref={bottomRef} />
        </section>

        <div className="composer-wrapper">
          {notice && (
            <div className="error-notice">
              <AlertCircle size={19} />
              {notice}
            </div>
          )}

          <form
            className="composer"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            {attachment && (
              <div className="attachment-preview">
                <img
                  src={attachment.data}
                  alt="Reference attachment"
                />

                <span>{attachment.name}</span>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setAttachment(null)}
                  aria-label="Remove attachment"
                >
                  <X size={19} />
                </button>
              </div>
            )}

            {refineArtifactId && (
              <div className="attachment-preview">
                <Image size={23} />
                Refining previous media

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setRefineArtifactId(null)}
                  aria-label="Remove refinement reference"
                >
                  <X size={19} />
                </button>
              </div>
            )}

            {showUrlInput && (
              <div className="url-input">
                <Link2 size={19} />

                <input
                  placeholder="Paste a public HTTPS image URL"
                  value={referenceUrl}
                  onChange={(event) =>
                    setReferenceUrl(event.target.value)
                  }
                />

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => {
                    setReferenceUrl("");
                    setShowUrlInput(false);
                  }}
                  aria-label="Remove URL"
                >
                  <X size={19} />
                </button>
              </div>
            )}

            <textarea
              value={prompt}
              onChange={(event) =>
                setPrompt(event.target.value)
              }
              placeholder={
                waitingForAnswer
                  ? "Answer the agent's question above to continue."
                  : "Describe what you want to create..."
              }
              rows={3}
              maxLength={10000}
              disabled={waitingForAnswer || modeMismatch}
              aria-label="Creative prompt"
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
            />

            <div className="composer-bottom">
              <div className="composer-tools">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(event) => {
                    selectFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />

                <button
                  type="button"
                  className="tool-button"
                  disabled={loading || waitingForAnswer}
                  onClick={() => fileRef.current?.click()}
                  aria-label="Attach reference image"
                >
                  <Paperclip size={21} />
                  <span>Attach</span>
                </button>

                <button
                  type="button"
                  className="tool-button"
                  disabled={loading || waitingForAnswer}
                  onClick={() => setShowUrlInput((value) => !value)}
                  aria-label="Attach image URL"
                >
                  <Link2 size={21} />
                  <span>URL</span>
                </button>

                <select
                  value={mediaType}
                  disabled={loading || waitingForAnswer}
                  aria-label="Media type"
                  onChange={(event) =>
                    setMediaType(event.target.value as MediaType)
                  }
                >
                  <option value="auto">Auto</option>
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <button
                className="send-button"
                type="submit"
                aria-label="Send prompt"
                disabled={
                  !prompt.trim() ||
                  loading ||
                  waitingForAnswer ||
                  modeMismatch
                }
              >
                {loading ? (
                  <LoaderCircle size={24} className="spinner" />
                ) : (
                  <ArrowUp size={25} />
                )}
              </button>
            </div>
          </form>

          <p className="composer-caption">
            {mode === "live"
              ? "Live generation may consume fal credits."
              : "Explore the creative workflow without spending credits."}
          </p>
        </div>
      </main>
    </div>
  );
}