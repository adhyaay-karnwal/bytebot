"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { ChatInput } from "@/components/messages/ChatInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { startTask } from "@/utils/taskUtils";
import { Model } from "@/types";
import { TaskList } from "@/components/tasks/TaskList";
import {
  Sparkles,
  Inbox,
  Rocket,
  ShieldCheck,
  Workflow,
  FolderSync,
  PanelsTopLeft,
  ClipboardList,
  Radio,
  Cpu,
  HardDrive,
  ChevronRight,
  GaugeCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type FileWithBase64 = {
  name: string;
  base64: string;
  type: string;
  size: number;
};

type QuickAction = {
  title: string;
  description: string;
  prompt: string;
  icon: LucideIcon;
};

type WorkspaceShortcut = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const quickActions: QuickAction[] = [
  {
    title: "Research swarm",
    description: "Fan out browsers, capture notes, and return a brief.",
    prompt:
      "Spin up a research swarm on my computer. Open multiple browser windows, gather the latest announcements from our top 5 competitors, capture screenshots, and generate a summary deck in Keynote on my desktop.",
    icon: Sparkles,
  },
  {
    title: "Inbox autopilot",
    description: "Draft replies, archive noise, and flag blockers.",
    prompt:
      "Launch my email client and triage today's inbox. Draft replies in separate docs for anything that needs my approval, archive newsletters, and drop a status summary in a new note on the desktop.",
    icon: Inbox,
  },
  {
    title: "Release prep squad",
    description: "Update changelog, package builds, notify stakeholders.",
    prompt:
      "Prepare the upcoming release. Update the changelog from the latest commits, package installers for each platform into the Releases folder, and draft announcement emails for product, sales, and support.",
    icon: Rocket,
  },
  {
    title: "Compliance sweep",
    description: "Collect evidence, export logs, and prepare a report.",
    prompt:
      "Run a compliance sweep for today's audit. Export the latest access logs, collect policy docs into an 'Audit' folder on my desktop, and produce a checklist of outstanding items.",
    icon: ShieldCheck,
  },
  {
    title: "Workflow capture",
    description: "Record a Loom, document steps, and sync to Notion.",
    prompt:
      "Record a Loom walkthrough of the vendor onboarding flow, write step-by-step documentation, and sync it to the 'Runbooks' page in Notion.",
    icon: Workflow,
  },
  {
    title: "Workspace cleanup",
    description: "Organize downloads, tag assets, and prep for tomorrow.",
    prompt:
      "Clean up my downloads folder. Sort receipts into Finance/Receipts, move large media into the Archive drive, and leave me a markdown summary of what changed.",
    icon: FolderSync,
  },
];

const workspaceShortcuts: WorkspaceShortcut[] = [
  {
    title: "Command center",
    description: "Monitor agents, step in live, and review artifacts instantly.",
    icon: PanelsTopLeft,
  },
  {
    title: "Revenue cockpit",
    description: "Refresh CRM exports, annotate pipelines, and prep outreach.",
    icon: ClipboardList,
  },
  {
    title: "Systems health",
    description: "Check resource usage, restart automations, and inspect logs.",
    icon: Radio,
  },
];

export default function Home() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<FileWithBase64[]>([]);
  const [systemInfo, setSystemInfo] = useState<{
    cores: number | null;
    memory: number | null;
    platform: string;
  }>({
    cores: null,
    memory: null,
    platform: "",
  });

  const router = useRouter();

  useEffect(() => {
    fetch("/api/tasks/models")
      .then((res) => res.json())
      .then((data) => {
        setModels(data);
        if (data.length > 0) setSelectedModel(data[0]);
      })
      .catch((err) => console.error("Failed to load models", err));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const { hardwareConcurrency, platform } = window.navigator;
    const deviceMemory =
      typeof (navigator as any).deviceMemory === "number"
        ? (navigator as any).deviceMemory
        : null;

    setSystemInfo({
      cores: typeof hardwareConcurrency === "number" ? hardwareConcurrency : null,
      memory: deviceMemory,
      platform: platform ?? "",
    });
  }, []);

  const parallelCapacity = useMemo(() => {
    if (systemInfo.cores && systemInfo.cores > 1) {
      return Math.max(2, Math.floor(systemInfo.cores / 2));
    }

    return 2;
  }, [systemInfo.cores]);

  const handleSend = async () => {
    if (!input.trim()) return;

    setIsLoading(true);

    try {
      if (!selectedModel) throw new Error("No model selected");

      const taskData: {
        description: string;
        model: Model;
        files?: FileWithBase64[];
      } = {
        description: input,
        model: selectedModel,
      };

      if (uploadedFiles.length > 0) {
        taskData.files = uploadedFiles;
      }

      const task = await startTask(taskData);

      if (task && task.id) {
        router.push(`/tasks/${task.id}`);
      } else {
        console.error("Failed to create task");
      }
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (files: FileWithBase64[]) => {
    setUploadedFiles(files);
  };

  const handleQuickAction = (action: QuickAction) => {
    setInput(action.prompt);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05040b] text-white">
      <div className="pointer-events-none absolute -left-48 -top-72 h-[34rem] w-[34rem] rounded-full bg-[#5b5bf6]/15 blur-3xl" />
      <div className="pointer-events-none absolute right-[-12rem] top-[-10rem] h-[32rem] w-[32rem] rounded-full bg-[#11b3b8]/15 blur-[160px]" />
      <div className="pointer-events-none absolute bottom-[-18rem] left-1/2 h-[46rem] w-[46rem] -translate-x-1/2 rounded-full bg-[#f77c58]/10 blur-[220px]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <div className="px-6 pt-8">
          <Header />
        </div>

        <main className="mx-auto flex w-full max-w-[1300px] flex-1 flex-col gap-10 px-6 pb-16 pt-10">
          <section className="grid flex-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="space-y-10">
              <div className="rounded-[36px] border border-white/15 bg-white/10 p-8 shadow-[0_40px_160px_rgba(10,12,30,0.45)] backdrop-blur-3xl">
                <div className="space-y-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.45em] text-white/60">
                    Bytebot OS
                  </span>
                  <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
                    Command a desktop full of local AI agents.
                  </h1>
                  <p className="max-w-2xl text-base text-white/70">
                    Bytebot now runs directly on your machine, letting you spawn
                    isolated agents that use your real apps, files, and
                    workflows&mdash;no cloud handoff required.
                  </p>
                </div>

                <div className="mt-8 rounded-[28px] border border-white/15 bg-black/40 p-5 shadow-inner backdrop-blur-xl">
                  <ChatInput
                    input={input}
                    isLoading={isLoading}
                    onInputChange={setInput}
                    onSend={handleSend}
                    onFileUpload={handleFileUpload}
                    minLines={2}
                    placeholder="Ask Bytebot to automate something on this computer..."
                  />

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-3 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm text-white/80">
                      <span className="text-xs uppercase tracking-[0.3em] text-white/50">
                        Model
                      </span>
                      <Select
                        value={selectedModel?.name}
                        onValueChange={(val) =>
                          setSelectedModel(
                            models.find((m) => m.name === val) || null,
                          )
                        }
                      >
                        <SelectTrigger className="w-[220px] rounded-full border border-white/0 bg-transparent text-sm text-white/90 shadow-none outline-none focus:ring-0">
                          <SelectValue placeholder="Select a model" />
                        </SelectTrigger>
                        <SelectContent className="border border-white/10 bg-[#0f0f1a]/95 text-white">
                          {models.map((m) => (
                            <SelectItem key={m.name} value={m.name}>
                              {m.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-white/70">
                      <GaugeCircle className="h-4 w-4 text-emerald-300" />
                      <span>{parallelCapacity} parallel agents ready</span>
                    </div>

                    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-white/70">
                      <Radio className="h-4 w-4 text-sky-300" />
                      <span>Local runtime active</span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.45em] text-white/60">
                      Quick deployments
                    </p>
                    <p className="mt-2 text-sm text-white/60">
                      Launch a ready-made playbook and Bytebot will orchestrate the
                      workflow across your desktop.
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {quickActions.map((action) => (
                    <button
                      key={action.title}
                      type="button"
                      onClick={() => handleQuickAction(action)}
                      className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/10 p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-white/40 hover:bg-white/15"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-white">
                            {action.title}
                          </h3>
                          <p className="mt-2 text-sm text-white/70">
                            {action.description}
                          </p>
                        </div>
                        <action.icon className="h-6 w-6 text-white/50 transition group-hover:text-white" />
                      </div>
                      <span className="mt-6 inline-flex items-center text-xs font-semibold uppercase tracking-[0.3em] text-white/60 group-hover:text-white">
                        Load prompt
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-[32px] border border-white/10 bg-white/10 p-6 backdrop-blur-3xl">
                <TaskList
                  className="space-y-4"
                  title="Activity feed"
                  description="See everything your agents have completed on this desktop."
                />
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-[32px] border border-white/10 bg-white/10 p-6 backdrop-blur-3xl">
                <h3 className="text-xs font-semibold uppercase tracking-[0.45em] text-white/60">
                  Local capacity
                </h3>
                <div className="mt-5 space-y-4 text-sm text-white/70">
                  <div className="flex items-center justify-between">
                    <span>Logical cores</span>
                    <span className="text-base font-semibold text-white">
                      {systemInfo.cores ?? "Detecting"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Memory budget</span>
                    <span>
                      {systemInfo.memory ? `${systemInfo.memory} GB` : "Adaptive"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Parallel queue</span>
                    <span>{parallelCapacity} agents</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Platform</span>
                    <span>{systemInfo.platform || "Your machine"}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs text-white/60">
                  <Cpu className="h-4 w-4 text-emerald-300" />
                  <span>Agents execute with hardware acceleration when available.</span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-white/60">
                  <HardDrive className="h-4 w-4 text-sky-300" />
                  <span>Persistent workspaces stay on your local drives.</span>
                </div>
              </div>

              <div className="rounded-[32px] border border-white/10 bg-white/10 p-6 backdrop-blur-3xl">
                <h3 className="text-xs font-semibold uppercase tracking-[0.45em] text-white/60">
                  Pinned zones
                </h3>
                <div className="mt-5 space-y-4">
                  {workspaceShortcuts.map((zone) => (
                    <div
                      key={zone.title}
                      className="group flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:border-white/30 hover:bg-white/15"
                    >
                      <div>
                        <p className="text-base font-semibold text-white">
                          {zone.title}
                        </p>
                        <p className="mt-1 text-sm text-white/70">
                          {zone.description}
                        </p>
                      </div>
                      <zone.icon className="h-5 w-5 text-white/50 transition group-hover:text-white" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[32px] border border-white/10 bg-white/10 p-6 backdrop-blur-3xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.45em] text-white/60">
                    Live queue
                  </h3>
                  <button
                    type="button"
                    onClick={() => router.push("/tasks")}
                    className="text-xs font-medium uppercase tracking-[0.3em] text-white/70 transition hover:text-white"
                  >
                    Open tasks
                  </button>
                </div>
                <TaskList
                  limit={3}
                  showHeader={false}
                  className="mt-5 space-y-3"
                />
              </div>
            </aside>
          </section>
        </main>
      </div>
    </div>
  );
}
