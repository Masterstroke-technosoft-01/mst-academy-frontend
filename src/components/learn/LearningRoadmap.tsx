"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useReactFlow,
  type Edge,
  type Node,
  MarkerType,
  Position,
  Handle,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Link from "next/link";
import { useEffect, useMemo, useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Curriculum, ModuleMeta, SubmoduleMeta } from "@/lib/types";
import type { ModuleStatus } from "@/lib/progress";
import { useTheme } from "@/components/ThemeProvider";
import { useRoadmapStore } from "@/components/learn/roadmap/roadmapStore";
import { getCardModuleTitle, getCardSubmoduleTitle } from "@/lib/display-titles";
import { getModule, getSubmodule, registerSubmoduleMetadata, registerModuleIdMapping } from "@/lib/curriculum";
import {
  getModuleProgressPercent,
  getSubmoduleProgress,
  getModuleStatus,
  isSubmoduleLocked,
  PASS_THRESHOLD,
} from "@/lib/progress";
import { useAuth } from "@/components/AuthProvider";
import { setSession } from "@/lib/auth";
import { RazorpayPayButton } from "@/components/payment/RazorpayPayButton";
import { PaymentSuccessModal, type PaymentSuccessData } from "@/components/payment/PaymentSuccessModal";
import {
  AlertCircle,
  Clock,
  BookOpen,
  ChevronRight,
  Flame,
  Globe,
  Lock,
  Play,
  Sparkles,
  Star,
  Trophy,
  Zap,
  Monitor,
  Building2,
  Check,
  Copy,
  Landmark,
  User,
  CreditCard,
  QrCode,
  MapPin,
  FileText,
} from "lucide-react";
import { playExpand, playNavigate, playSelect } from "@/lib/sounds";
import { ModuleVideoModal } from "./ModuleVideoModal";

type PhaseNodeVisual = {
  phaseId: string;
  title: string;
  color: string;
  active: boolean;
  dimmed: boolean;
  modulesCount: number;
};

type ModuleNodeVisual = {
  module: ModuleMeta;
  phaseId: string;
  color: string;
  status: ModuleStatus;
  progress: number;
  locked: boolean;
  active: boolean;
  dimmed: boolean;
  onSelect: () => void;
  onPlayVideo?: (module: ModuleMeta) => void;
};

type SubmoduleNodeVisual = {
  module: ModuleMeta;
  sub: SubmoduleMeta;
  index: number;
  color: string;
  locked: boolean;
  active: boolean;
  dimmed: boolean;
  onSelect: () => void;
  progressPct: number;
};

const PHASE_STYLE = {
  "phase-1": { icon: Globe, color: "#3b82f6", gradient: "from-blue-500/35 to-cyan-400/15", label: "Foundation" },
  "phase-2": { icon: Zap, color: "#a855f7", gradient: "from-purple-500/35 to-violet-400/15", label: "Tooling" },
  "phase-3": { icon: Star, color: "#22c55e", gradient: "from-emerald-500/30 to-teal-400/15", label: "Build" },
  "phase-4": { icon: Trophy, color: "#e31e24", gradient: "from-red-500/35 to-orange-400/15", label: "Launch" },
} satisfies Record<string, { icon: any; color: string; gradient: string; label: string }>;

function tint(color: string, alphaHex: string) {
  // Accepts hex-like colors. We keep it simple by using opacity overlay where needed.
  return `${color}${alphaHex}`;
}

const PhaseCardNode = memo(function PhaseCardNode({
  data,
}: {
  data: PhaseNodeVisual & { onSelect: () => void };
}) {
  const phaseStyle = PHASE_STYLE[data.phaseId as keyof typeof PHASE_STYLE];
  const Icon = phaseStyle?.icon ?? Globe;
  const { color, active, dimmed, title, modulesCount } = data;
  return (
    <motion.div
      initial={false}
      animate={{
        opacity: dimmed ? 0.35 : 1,
        scale: dimmed ? 0.93 : active ? 1.02 : 1,
      }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      onClick={() => {
        playExpand();
        data.onSelect();
      }}
      style={{ cursor: "pointer" }}
      className="relative"
    >
      {/* Handles for snake routing */}
      <Handle type="source" position={Position.Right} id="right-source" className="opacity-0" />
      <Handle type="target" position={Position.Left} id="left-target" className="opacity-0" />
      <Handle type="source" position={Position.Bottom} id="bottom-source" className="opacity-0" />
      <Handle type="target" position={Position.Top} id="top-target" className="opacity-0" />
      <Handle type="source" position={Position.Left} id="left-source" className="opacity-0" />
      <Handle type="target" position={Position.Right} id="right-target" className="opacity-0" />
      <div
        className={`group relative flex flex-col justify-between min-h-[160px] sm:min-h-[180px] w-[min(calc(100vw-2.5rem),420px)] max-w-[420px] sm:w-[360px] md:w-[420px] rounded-2xl sm:rounded-3xl border border-[var(--border)] bg-[var(--surface)]/70 backdrop-blur-md p-4 sm:p-6 shadow-lg`}
        style={{
          boxShadow: active
            ? `0 18px 60px ${color}33`
            : dimmed
              ? "none"
              : "0 10px 40px rgba(0,0,0,0.06)",
          borderColor: active ? tint(color, "66") : undefined,
        }}
      >
        <div
          className={`absolute inset-0 -z-10 rounded-2xl sm:rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${active ? "opacity-100" : ""
            }`}
          style={{
            background: `linear-gradient(135deg, ${color}33, transparent 55%), radial-gradient(ellipse at 30% 30%, ${color}22, transparent 60%)`,
          }}
        />
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <span
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl mt-0.5"
                style={{
                  background: `linear-gradient(135deg, ${color}26, transparent 60%)`,
                  border: `1px solid ${tint(color, "50")}`,
                }}
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" style={{ color }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                  Phase {data.phaseId.split("-")[1]} • {phaseStyle?.label ?? "Phase"}
                </p>
                <h3 className="mt-0.5 text-sm sm:text-lg font-extrabold text-[var(--text)] line-clamp-2 leading-snug">{title}</h3>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-bold text-[var(--text-muted)]">
                {modulesCount} modules
              </span>
              {active && (
                <span className="rounded-full bg-mst-red/10 px-3 py-1 text-[11px] font-bold text-mst-red">
                  Expanded
                </span>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <ChevronRight className="h-5 w-5 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="relative flex-1 h-2 rounded-full bg-[var(--border)] overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
              style={{
                width: active ? "100%" : "35%",
                background: `linear-gradient(90deg, ${color}40, ${color})`,
                boxShadow: active ? `0 0 10px ${color}55` : undefined,
              }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
});

const ModuleCardNode = memo(function ModuleCardNode({ data }: { data: ModuleNodeVisual }) {
  const { module, status, progress, locked, active, dimmed, color, onPlayVideo } = data;
  const title = getCardModuleTitle(module.title);
  const subCount = module.submodules.length;
  const hasVideo = Boolean(module.videoUrl) && !locked;

  const badge =
    status === "completed"
      ? "Completed"
      : status === "active"
        ? "In Progress"
        : "Locked";

  return (
    <motion.div
      initial={false}
      whileTap={{ scale: 0.98 }}
      whileHover={{ scale: active ? 1.03 : 1.01 }}
      animate={{
        opacity: dimmed ? 0.35 : 1,
        scale: active ? 1.03 : 1,
      }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      className="relative"
      style={{ pointerEvents: locked ? "none" : "auto" }}
      onClick={() => {
        if (!locked) {
          playNavigate();
          data.onSelect();
        }
      }}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
      <Handle type="target" position={Position.Left} id="left-target" className="opacity-0" />
      <Handle type="source" position={Position.Right} id="right-source" className="opacity-0" />
      <div
        className={`w-[min(calc(100vw-2.5rem),480px)] max-w-[480px] min-h-[160px] sm:min-h-[175px] flex flex-col justify-between rounded-2xl sm:rounded-3xl border bg-[var(--surface)]/80 backdrop-blur-md p-4 sm:p-6 shadow-md transition-all duration-300 ${active
          ? "border-[var(--border-strong)]"
          : locked
            ? "border-[var(--border)] opacity-80"
            : "border-[var(--border)] hover:shadow-xl hover:-translate-y-1"
          }`}
        style={{
          borderColor: active ? tint(color, "80") : undefined,
          boxShadow: active ? `0 18px 60px ${color}33` : undefined,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5 sm:gap-3 flex-1">
            <span
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl mt-0.5"
              style={{
                background: `linear-gradient(135deg, ${color}22, transparent 60%)`,
                border: `1px solid ${tint(color, "55")}`,
              }}
            >
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" style={{ color }} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                Module {module.index}
              </p>
              <h4 className="mt-0.5 line-clamp-2 text-sm sm:text-lg font-extrabold text-[var(--text)] leading-snug">
                {title}
              </h4>
            </div>
          </div>
          <div className="shrink-0 mt-0.5 flex flex-col items-end gap-2">
            {status === "locked" ? (
              <Lock className="h-4 w-4 text-[var(--text-muted)]/70" />
            ) : (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-mst-red/10 px-2.5 py-1 text-[10px] font-bold text-mst-red"
                style={{ background: `${color}18`, color }}
              >
                {badge}
              </span>
            )}
            {hasVideo && (
              <button
                type="button"
                aria-label={`Play video for Module ${module.index ?? module.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onPlayVideo?.(module);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white shadow-lg transition-transform hover:scale-110"
              >
                <Play size={13} className="ml-0.5 fill-white" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-muted)] font-medium">
              {progress === 100 ? "Completed" : "Progress"}
            </span>
            <span className="font-bold" style={{ color }}>
              {progress}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${progress}%`,
                background: status === "completed"
                  ? `linear-gradient(90deg, #22c55e, ${color})`
                  : `linear-gradient(90deg, ${color}, #ff7a18)`,
                boxShadow: active ? `0 0 20px ${color}55` : undefined,
              }}
            />
          </div>
        </div>

        {active && (
          <div className="pointer-events-none absolute -right-2 -top-2 h-10 w-10 rounded-full bg-mst-red/10 blur-[10px]" />
        )}
      </div>
    </motion.div>
  );
});

const SubmoduleChipNode = memo(function SubmoduleChipNode({
  data,
}: {
  data: SubmoduleNodeVisual;
}) {
  const { module, index, sub, locked, active, dimmed, color, progressPct } = data;
  const title = getCardSubmoduleTitle(sub.title);

  return (
    <motion.div
      initial={false}
      whileTap={{ scale: 0.96 }}
      whileHover={{ scale: active ? 1.07 : 1.02 }}
      animate={{
        opacity: dimmed ? 0.35 : 1,
        scale: active ? 1.05 : 1,
      }}
      transition={{ type: "spring", stiffness: 240, damping: 22 }}
      onClick={() => {
        if (!locked) {
          playSelect();
          data.onSelect();
        }
      }}
      style={{ cursor: locked ? "not-allowed" : "pointer", pointerEvents: locked ? "none" : "auto" }}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
      <Handle type="target" position={Position.Left} id="left-target" className="opacity-0" />
      <Handle type="source" position={Position.Right} id="right-source" className="opacity-0" />
      <div
        className={`w-[min(calc(100vw-2.5rem),400px)] max-w-[400px] rounded-2xl border bg-[var(--surface)]/80 backdrop-blur-md p-3.5 sm:p-5 shadow-sm transition-all duration-300 ${active
          ? "border-[var(--border-strong)] shadow-xl"
          : locked
            ? "opacity-70"
            : "hover:-translate-y-0.5 hover:shadow-md"
          }`}
        style={{
          borderColor: active ? tint(color, "85") : undefined,
          boxShadow: active ? `0 18px 50px ${color}2a` : undefined,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              {module.index || 1}.{index + 1}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs sm:text-base font-bold text-[var(--text)] leading-snug">{title}</p>
          </div>
          <div className="shrink-0">
            {locked ? (
              <Lock className="h-4 w-4 text-[var(--text-muted)]/70" />
            ) : active ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-mst-red/10 px-2 py-1 text-[10px] font-bold text-mst-red" style={{ background: `${color}18`, color }}>
                Active
              </span>
            ) : (
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-muted)]">
                +
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-[10px] font-semibold text-[var(--text-muted)]">
          <span>{progressPct === 100 ? "Completed" : "Progress"}</span>
          <span style={{ color }}>{progressPct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${progressPct}%`, background: `linear-gradient(90deg, ${color}, #ff7a18)` }}
          />
        </div>
      </div>
    </motion.div>
  );
});

function CameraController({ targetNodeIds }: { targetNodeIds: string[] }) {
  const rf = useReactFlow();

  useEffect(() => {
    if (!targetNodeIds.length) return;
    const t = setTimeout(() => {
      try {
        rf.fitView({
          nodes: targetNodeIds.map((id) => ({ id })) as any,
          padding: 0.12,
          duration: 600,
          minZoom: 0.85,
          maxZoom: 1.0,
        });
      } catch {
        // ignore
      }
    }, 60);
    return () => clearTimeout(t);
  }, [rf, targetNodeIds]);

  return null;
}

async function fetchWithAuth(url: string) {
  const token = typeof window !== "undefined" ? localStorage.getItem("admin-token") : null;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return fetch(url, {
    credentials: "include",
    headers,
  });
}

function computeProgressPctForSubmodule(moduleId: string | number, slug: string) {
  const p = getSubmoduleProgress(moduleId, slug);
  const sub = getSubmodule(moduleId, slug);
  const hasAssessment = sub?.hasAssessment ?? false;
  if (!hasAssessment) {
    return p.lessonComplete ? 100 : 0;
  }
  const base = (p.lessonComplete ? 50 : 0) + (p.assessmentComplete ? 50 : 0);
  return Math.min(100, Math.round(base));
}

function Breadcrumb({
  phaseTitle,
  moduleTitle,
  subTitle,
  onBackPhase,
  onBackModule,
  onResetAll,
}: {
  phaseTitle?: string;
  moduleTitle?: string;
  subTitle?: string;
  onBackPhase: () => void;
  onBackModule: () => void;
  onResetAll: () => void;
}) {
  const formattedModuleTitle = moduleTitle ? getCardModuleTitle(moduleTitle) : undefined;
  const formattedSubTitle = subTitle ? getCardSubmoduleTitle(subTitle) : undefined;

  return (
    <nav
      aria-label="Breadcrumb"
      className="w-full max-w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md p-3 sm:px-4 sm:py-3 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs font-semibold leading-relaxed">
        <button
          type="button"
          onClick={onResetAll}
          className="inline-flex items-center text-mst-red hover:underline transition-colors shrink-0 font-bold cursor-pointer"
        >
          Home
        </button>

        {phaseTitle && (
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <button
              type="button"
              onClick={onBackPhase}
              className={`transition-colors hover:text-mst-red hover:underline text-left cursor-pointer ${
                moduleTitle || subTitle
                  ? "text-[var(--text-muted)] font-medium"
                  : "text-[var(--text)] font-bold"
              }`}
            >
              {phaseTitle}
            </button>
          </div>
        )}

        {formattedModuleTitle && (
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <button
              type="button"
              onClick={onBackModule}
              className={`transition-colors hover:text-mst-red hover:underline text-left cursor-pointer ${
                subTitle
                  ? "text-[var(--text-muted)] font-medium"
                  : "text-[var(--text)] font-bold"
              }`}
            >
              {formattedModuleTitle}
            </button>
          </div>
        )}

        {formattedSubTitle && (
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <span className="text-[var(--text)] font-bold text-left">
              {formattedSubTitle}
            </span>
          </div>
        )}
      </div>
    </nav>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 14;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" className="shrink-0">
      <circle cx="19" cy="19" r={r} stroke="rgba(227,30,36,0.18)" strokeWidth="6" fill="none" />
      <circle
        cx="19"
        cy="19"
        r={r}
        stroke="url(#mstGrad)"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c - dash}`}
        transform="rotate(-90 19 19)"
      />
      <defs>
        <linearGradient id="mstGrad" x1="0" y1="0" x2="38" y2="38">
          <stop offset="0%" stopColor="#e31e24" />
          <stop offset="100%" stopColor="#ff7a18" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function LearningRoadmap({ curriculum: initialCurriculum }: { curriculum: Curriculum }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const { user, refresh } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [showMobileWarningPopup, setShowMobileWarningPopup] = useState(false);
  const [playingModule, setPlayingModule] = useState<ModuleMeta | null>(null);

  const {
    activePhaseId,
    activeModuleId,
    activeSubmoduleSlug,
    setPhase,
    setModule,
    setSubmodule,
    resetAll,
    backToModule,
    backToPhase,
  } = useRoadmapStore();

  const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
  const courseId = "6a2934912b48a13769669f8e";

  const [userProfile, setUserProfile] = useState<any>(null);
  const [apiDiscount, setApiDiscount] = useState<number | null>(null);
  const [hasSubmittedPayment, setHasSubmittedPayment] = useState(false);
  const [isPaymentVerified, setIsPaymentVerified] = useState(false);

  const checkPaymentStatus = async (profileUser?: any) => {
    const activeUser = profileUser || userProfile || user;
    const profilePaymentVerified = !!(activeUser?.isPaymentVerified || activeUser?.paymentVerified);
    const r = activeUser?.role?.toLowerCase();
    const isAdmin = r === "admin" || r === "s_admin" || r === "superadmin" || r === "super_admin" || r === "super-admin" || r === "super admin";
    const fetchURL = isAdmin
      ? `${baseURL}/api/node-purchase`
      : `${baseURL}/api/node-purchase/me?id=${activeUser?.id || activeUser?._id}`;

    try {
      const res = await fetchWithAuth(fetchURL);
      if (res.ok) {
        const data = await res.json();
        let list: any[] = [];
        if (Array.isArray(data)) {
          list = data;
        } else if (data?.purchase) {
          list = [data.purchase];
        } else if (data?.data) {
          list = Array.isArray(data.data) ? data.data : [data.data];
        } else if (data?.purchases) {
          list = Array.isArray(data.purchases) ? data.purchases : [];
        } else if (data?.status) {
          list = [data];
        }

        if (list.length > 0) {
          const sorted = [...list].sort((a, b) => {
            const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
            const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
            return tb - ta;
          });
          const latest = sorted[0];

          if (latest.status === "PENDING") {
            setHasSubmittedPayment(true);
            setIsPaymentVerified(false);
          } else if (latest.status === "APPROVED") {
            setHasSubmittedPayment(true);
            setIsPaymentVerified(true);
          } else if (latest.status === "REJECTED") {
            setHasSubmittedPayment(false);
            setIsPaymentVerified(false);
          } else {
            setHasSubmittedPayment(profilePaymentVerified);
            setIsPaymentVerified(profilePaymentVerified);
          }
        } else {
          setHasSubmittedPayment(profilePaymentVerified);
          setIsPaymentVerified(profilePaymentVerified);
        }
      } else {
        setIsPaymentVerified(profilePaymentVerified);
        setHasSubmittedPayment(profilePaymentVerified);
      }
    } catch (err) {
      console.error("Error checking payment status:", err);
      setIsPaymentVerified(profilePaymentVerified);
      setHasSubmittedPayment(profilePaymentVerified);
    }
  };

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetchWithAuth(`${baseURL}/api/me`);
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            setUserProfile(data.user);
            if (data.user.isPaymentVerified || data.user.paymentVerified) {
              setIsPaymentVerified(true);
            }
            return data.user;
          }
        }
      } catch (err) {
        console.error("Error fetching user profile:", err);
      }
      return null;
    }
    async function fetchDiscount() {
      try {
        const res = await fetch(`${baseURL}/api/me/discount`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.discountPercentage === "number") {
            setApiDiscount(data.discountPercentage);
          }
        }
      } catch (err) {
        console.error("Error fetching discount:", err);
      }
    }
    async function loadData() {
      const freshUser = await fetchProfile();
      if (freshUser) {
        if (!user) {
          setSession(freshUser);
          refresh();
        }
        await fetchDiscount();
        await checkPaymentStatus(freshUser);
      }
    }
    loadData();
  }, [user?.id, baseURL]);

  // Payment proof submission (same form + API as the dashboard's "Request Course Allocation").
  const [isAllocationModalOpen, setIsAllocationModalOpen] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState<PaymentSuccessData | null>(null);
  const [allocationForm, setAllocationForm] = useState({
    accountHolderName: "",
    category: "",
    amountPaid: "",
    paymentDate: "",
    transactionId: "",
    paymentMethod: "",
    paymentScreenshotUrl: "",
    additionalNotes: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    country: "",
  });
  const [screenshotFileName, setScreenshotFileName] = useState("");
  const [allocationErrors, setAllocationErrors] = useState<Record<string, string>>({});
  const [isSubmittingAllocation, setIsSubmittingAllocation] = useState(false);
  const [copiedBankKey, setCopiedBankKey] = useState<string | null>(null);

  const handleCopyBank = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedBankKey(key);
    setTimeout(() => setCopiedBankKey(null), 2000);
  };
  const [paymentToast, setPaymentToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showPaymentToast = (message: string, type: "success" | "error" = "success") => {
    setPaymentToast({ message, type });
    setTimeout(() => setPaymentToast(null), 4000);
  };

  const openPaymentModal = () => {
    const categoryByRole: Record<string, string> = {
      student: "STUDENT",
      validator: "VALIDATOR",
      "working-professional": "WORKING_PROFESSIONAL",
      working_professional: "WORKING_PROFESSIONAL",
      "non-validator": "NON_VALIDATOR",
      course_only: "NON_VALIDATOR",
    };
    setAllocationForm((prev) => ({
      ...prev,
      accountHolderName: prev.accountHolderName || user?.fullName || "",
      category: prev.category || (user?.role ? categoryByRole[user.role.toLowerCase()] : "") || "",
    }));
    setIsAllocationModalOpen(true);
  };

  const compressImage = (base64Str: string, maxWidth = 1024, maxHeight = 1024): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.7));
        } else {
          resolve(base64Str);
        }
      };
      img.onerror = () => {
        resolve(base64Str);
      };
    });
  };

  const handleAllocationFieldChange = (field: keyof typeof allocationForm, value: string) => {
    setAllocationForm((prev) => ({ ...prev, [field]: value }));
    setAllocationErrors((prev) => {
      if (!prev[field]) return prev;
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Your file size is more than 5MB. Please upload a proper file up to 5MB.");
        e.target.value = "";
        return;
      }
      setAllocationErrors((prev) => {
        if (!prev.paymentScreenshotUrl) return prev;
        const newErrors = { ...prev };
        delete newErrors.paymentScreenshotUrl;
        return newErrors;
      });
      const reader = new FileReader();
      reader.onloadend = async () => {
        const rawBase64 = reader.result as string;
        try {
          const compressedBase64 = await compressImage(rawBase64);
          setAllocationForm((prev) => ({ ...prev, paymentScreenshotUrl: compressedBase64 }));
          setScreenshotFileName(file.name);
        } catch (err) {
          console.error("Compression failed, using raw base64:", err);
          setAllocationForm((prev) => ({ ...prev, paymentScreenshotUrl: rawBase64 }));
          setScreenshotFileName(file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAllocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!allocationForm.accountHolderName.trim()) errors.accountHolderName = "Account holder name is required";
    if (!allocationForm.category) errors.category = "Category is required";
    if (!allocationForm.amountPaid || isNaN(Number(allocationForm.amountPaid)) || Number(allocationForm.amountPaid) <= 0) {
      errors.amountPaid = "Amount paid is required and must be greater than 0";
    }
    if (!allocationForm.paymentDate) errors.paymentDate = "Payment date is required";
    if (!allocationForm.transactionId.trim()) errors.transactionId = "Transaction ID is required";
    if (!allocationForm.paymentMethod) errors.paymentMethod = "Payment method is required";
    if (!allocationForm.paymentScreenshotUrl.trim()) errors.paymentScreenshotUrl = "Payment screenshot is required";
    if (!allocationForm.addressLine1.trim()) errors.addressLine1 = "Address line 1 is required";
    if (!allocationForm.city.trim()) errors.city = "City is required";
    if (!allocationForm.district.trim()) errors.district = "District is required";
    if (!allocationForm.state.trim()) errors.state = "State is required";
    if (!allocationForm.pincode.trim()) errors.pincode = "Pincode is required";
    if (!allocationForm.country.trim()) errors.country = "Country is required";

    if (Object.keys(errors).length > 0) {
      setAllocationErrors(errors);
      return;
    }

    setAllocationErrors({});
    setIsSubmittingAllocation(true);

    try {
      const payload = {
        accountHolderName: allocationForm.accountHolderName,
        category: allocationForm.category,
        amountPaid: Number(allocationForm.amountPaid),
        paymentDate: new Date(allocationForm.paymentDate).toISOString(),
        transactionId: allocationForm.transactionId,
        paymentMethod: allocationForm.paymentMethod,
        paymentScreenshotUrl: allocationForm.paymentScreenshotUrl,
        additionalNotes: allocationForm.additionalNotes.trim() || undefined,
        addressLine1: allocationForm.addressLine1,
        addressLine2: allocationForm.addressLine2,
        city: allocationForm.city,
        district: allocationForm.district,
        state: allocationForm.state,
        pincode: allocationForm.pincode,
        country: allocationForm.country,
      };

      const res = await fetch(`${baseURL}/api/node-purchase`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showPaymentToast("Payment request submitted successfully!", "success");
        setIsAllocationModalOpen(false);
        setHasSubmittedPayment(true);
        checkPaymentStatus();
        setAllocationForm({
          accountHolderName: "",
          category: "",
          amountPaid: "",
          paymentDate: "",
          transactionId: "",
          paymentMethod: "",
          paymentScreenshotUrl: "",
          additionalNotes: "",
          addressLine1: "",
          addressLine2: "",
          city: "",
          district: "",
          state: "",
          pincode: "",
          country: "",
        });
        setScreenshotFileName("");
      } else {
        let errMsg = "Failed to submit payment request";
        try {
          const errData = await res.json();
          errMsg = errData.message || errData.error || errMsg;
        } catch { }
        showPaymentToast(errMsg, "error");
      }
    } catch (err: any) {
      console.error("API Error:", err);
      showPaymentToast(err?.message || "Failed to submit payment request", "error");
    } finally {
      setIsSubmittingAllocation(false);
    }
  };

  const [fetchedPhases, setFetchedPhases] = useState<any[]>([]);

  const [fetchedModules, setFetchedModules] = useState<any[]>([]);

  const [fetchedSubmodules, setFetchedSubmodules] = useState<Record<string, any[]>>({});
  const isFetchingSubmodules = !!activeModuleId && !fetchedSubmodules[String(activeModuleId)];
  const isUserAdmin = userProfile?.role?.toLowerCase() === "admin";
  const showTopVerificationBanner = !isUserAdmin && !!userProfile && !isPaymentVerified;
  const needsVerification = false; // !isUserAdmin && !!userProfile && !isPaymentVerified;

  // Fetch course phases & single phases on mount
  useEffect(() => {
    async function loadPhases() {
      try {
        const res = await fetchWithAuth(`${baseURL}/api/phases/course/${courseId}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            const sorted = [...json.data].sort((a, b) => (a.index || 0) - (b.index || 0));
            // The list endpoint already returns full phase documents, so no
            // per-phase detail fetch is needed (avoids an N+1 request storm).
            setFetchedPhases(sorted);
          }
        }
      } catch (err) {
        console.error("Error fetching course phases:", err);
      }
    }
    loadPhases();
  }, [baseURL, courseId]);

  // Fetch modules & single modules when activePhaseId is set
  const activePhaseDbId = useMemo(() => {
    if (!activePhaseId) return null;
    if (activePhaseId.startsWith("phase-")) {
      const idx = parseInt(activePhaseId.split("-")[1], 10) - 1;
      const ph = fetchedPhases[idx];
      return ph ? (ph._id || ph.id) : null;
    }
    return activePhaseId;
  }, [activePhaseId, fetchedPhases]);

  useEffect(() => {
    if (!activePhaseDbId) return;

    async function loadModules() {
      try {
        const res = await fetchWithAuth(`${baseURL}/api/modules/phase/${activePhaseDbId}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            const sorted = [...json.data].sort((a, b) => (a.index || 0) - (b.index || 0));
            // The list endpoint already returns full module documents, so no
            // per-module detail fetch is needed (avoids an N+1 request storm).
            setFetchedModules((prev) => {
              const filtered = prev.filter((pm) => String(pm.phaseId) !== String(activePhaseDbId));
              return [...filtered, ...sorted];
            });
          }
        }
      } catch (err) {
        console.error("Error fetching modules by phase:", err);
      }
    }
    loadModules();
  }, [baseURL, activePhaseDbId]);

  // Fetch submodules & single submodules when activeModuleId is set
  useEffect(() => {
    if (!activeModuleId) return;

    async function loadSubmodules() {
      try {
        // Standard API for paid/verified users (loads all submodules)
        const res = await fetchWithAuth(`${baseURL}/api/submodules/module/${activeModuleId}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            const sorted = [...json.data].sort((a, b) => (a.index || 0) - (b.index || 0));
            setFetchedSubmodules((prev) => ({
              ...prev,
              [String(activeModuleId)]: sorted,
            }));
            return;
          }
        }

        // If unpaid / payment verification pending, load trial submodule
        const trialSubmoduleId = "6a362637e3e011264a0a9739";
        const trialRes = await fetchWithAuth(`${baseURL}/api/submodules/trial/${trialSubmoduleId}`);
        if (trialRes.ok) {
          const trialJson = await trialRes.json();
          if (trialJson.success && trialJson.data) {
            const trialSub = trialJson.data;
            if (String(trialSub.moduleId) === String(activeModuleId) || !trialSub.moduleId) {
              setFetchedSubmodules((prev) => ({
                ...prev,
                [String(activeModuleId)]: [trialSub],
              }));
              return;
            }
          }
        }
      } catch (err) {
        console.error("Error fetching submodules:", err);
      }
      
      // Fallback: if we didn't return early (error or invalid data), set to empty array to stop loading
      setFetchedSubmodules((prev) => ({
        ...prev,
        [String(activeModuleId)]: [],
      }));
    }
    loadSubmodules();
  }, [baseURL, activeModuleId]);

  // Build the dynamic curriculum object
  const curriculum = useMemo(() => {
    if (fetchedPhases.length === 0) {
      return initialCurriculum;
    }

    const sortedPhases = [...fetchedPhases].sort((a, b) => (a.index || 0) - (b.index || 0));

    const phases = sortedPhases.map((p, idx) => {
      const uiId = `phase-${idx + 1}`;
      const phaseModules = fetchedModules.filter((m) => String(m.phaseId) === String(p._id || p.id));
      return {
        id: uiId,
        title: p.description || p.title || `Phase ${idx + 1}`,
        modules: phaseModules.map((m) => m._id || m.id),
        realmodulecount: p.realmodulecount,
        moduleCount: p.moduleCount,
      };
    });

    const modules = fetchedModules.map((m) => {
      const phaseIdx = sortedPhases.findIndex((p) => String(p._id || p.id) === String(m.phaseId));
      const uiPhaseId = phaseIdx !== -1 ? `phase-${phaseIdx + 1}` : m.phaseId;
      const moduleId = m._id || m.id;

      registerModuleIdMapping(moduleId, m.index);

      const staticMod = getModule(m.index);
      const hasFetched = fetchedSubmodules[moduleId] !== undefined;
      const subList = hasFetched
        ? fetchedSubmodules[moduleId]
        : (String(moduleId) === String(activeModuleId) ? [] : (staticMod?.submodules || []));

      const submodules = subList.map((s: any, sIdx: number) => {
        const staticSub = staticMod?.submodules[sIdx];
        const subObj = {
          id: s.id || s._id,
          slug: s.slug || s._id || s.id,
          filename: s.filename || s.contentFile || "",
          title: s.title || "",
          subtitle: s.subtitle || s.description || "",
          hasAssessment: s.hasAssessment !== undefined ? s.hasAssessment : (staticSub?.hasAssessment || false),
          totalMarks: s.totalMarks || staticSub?.totalMarks || 0,
          toc: s.toc || [],
        };
        registerSubmoduleMetadata(moduleId, subObj);
        return subObj;
      });

      return {
        id: moduleId,
        slug: m.slug || String(moduleId),
        title: m.title || "",
        phaseId: uiPhaseId,
        description: m.description || "",
        submodules,
        index: m.index,
        videoUrl: m.videoUrl || staticMod?.videoUrl || undefined,
      };
    });

    return { phases, modules };
  }, [initialCurriculum, fetchedPhases, fetchedModules, fetchedSubmodules]);

  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 });
  const [viewportW, setViewportW] = useState(1200);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMouse({ x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) });
  };

  useEffect(() => {
    setMounted(true);
    const sync = () => setViewportW(window.innerWidth);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  const isMobile = viewportW < 640;
  const isTablet = viewportW >= 640 && viewportW < 1024;

  const phaseById = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        title: string;
        modules: any[];
        realmodulecount?: string | number;
        moduleCount?: number;
      }
    >();
    for (const p of curriculum.phases) map.set(p.id, p);
    return map;
  }, [curriculum.phases]);

  const activePhase = activePhaseId ? phaseById.get(activePhaseId) : undefined;
  const modulesInActivePhase = useMemo(() => {
    if (!activePhaseId) return [];
    return curriculum.modules.filter((m) => String(m.phaseId) === String(activePhaseId));
  }, [activePhaseId, curriculum.modules]);

  const activeModule = useMemo(() => {
    if (!activeModuleId) return undefined;
    return curriculum.modules.find((m) => String(m.id) === String(activeModuleId));
  }, [activeModuleId, curriculum.modules]);

  const activeSubmodule = useMemo(() => {
    if (!activeModule || !activeSubmoduleSlug) return undefined;
    return activeModule.submodules.find((s) => String(s.slug) === String(activeSubmoduleSlug));
  }, [activeModule, activeSubmoduleSlug]);

  useEffect(() => {
    const isPanelOpen = Boolean(activeModule && activeSubmodule);
    if (isPanelOpen) {
      document.body.classList.add("submodule-panel-open");
    } else {
      document.body.classList.remove("submodule-panel-open");
    }

    return () => {
      document.body.classList.remove("submodule-panel-open");
    };
  }, [activeModule, activeSubmodule]);

  const nodesAndEdges = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const phaseOrder = ["phase-1", "phase-2", "phase-3", "phase-4"];
    const allModuleIds = curriculum.modules.map((m) => m.id);
    const getSlugs = (id: any) =>
      curriculum.modules.find((mm) => String(mm.id) === String(id))?.submodules.map((s) => s.slug) ?? [];

    const cardW = isMobile ? 280 : isTablet ? 300 : 320;
    let moduleGapY = isMobile ? 220 : 240;
    if (activePhaseId === "phase-3" && !activeModuleId) {
      moduleGapY = 170; // Reduced gap specifically for Phase 3
    }
    const subGapY = isMobile ? 150 : 160;

    // ── Submodule view: ONLY selected module + its lessons (vertical stack) ──
    if (activeModuleId && activeModule && activePhaseId) {
      const style = PHASE_STYLE[activePhaseId as keyof typeof PHASE_STYLE];
      const color = style?.color ?? "#e31e24";
      const mod = activeModule;
      const slugs = mod.submodules.map((s) => s.slug);
      const rawStatus = getModuleStatus(mod.id, allModuleIds, slugs, getSlugs);
      const progress = getModuleProgressPercent(mod.id, slugs);
      const status = isPaymentVerified && rawStatus === "locked" ? "active" : rawStatus;
      const moduleLocked = isPaymentVerified ? false : (status === "locked");
      const centerX = isMobile ? 20 : 80;

      nodes.push({
        id: `module-${mod.id}`,
        type: "moduleCard",
        position: { x: centerX, y: 0 },
        data: {
          module: mod,
          phaseId: activePhaseId,
          color,
          status,
          progress,
          locked: moduleLocked,
          active: true,
          dimmed: false,
          onSelect: () => { },
          onPlayVideo: setPlayingModule,
        } satisfies ModuleNodeVisual,
        draggable: false,
      });

      let lastUnlockedIndex = -1;
      mod.submodules.forEach((sub, i) => {
        const locked = isPaymentVerified ? false : isSubmoduleLocked(moduleLocked, i, mod.id, mod.submodules);
        if (!locked) {
          lastUnlockedIndex = i;
        }
      });

      // Progressive unlock: Show all unlocked submodules + 1 upcoming locked submodule
      const maxVisibleIndex = Math.min(
        mod.submodules.length - 1,
        lastUnlockedIndex >= 0 ? lastUnlockedIndex + 1 : 0
      );
      const visibleSubmodules = mod.submodules.slice(0, maxVisibleIndex + 1);

      visibleSubmodules.forEach((sub, i) => {
        const locked = isPaymentVerified ? false : isSubmoduleLocked(moduleLocked, i, mod.id, mod.submodules);
        const active = activeSubmoduleSlug === sub.slug;
        const dimmed = activeSubmoduleSlug != null && activeSubmoduleSlug !== sub.slug;
        const progressPct = computeProgressPctForSubmodule(mod.id, sub.slug);
        const subId = `sub-${mod.id}-${sub.slug}`;

        nodes.push({
          id: subId,
          type: "subChip",
          position: { x: centerX + (isMobile ? 0 : 20), y: 190 + i * subGapY },
          data: {
            module: mod,
            sub,
            index: i,
            color,
            locked,
            active,
            dimmed,
            onSelect: () => {
              if (!locked) {
                setSubmodule(sub.slug);
              }
            },
            progressPct,
          } satisfies SubmoduleNodeVisual,
          draggable: false,
        });
      });

      return { nodes, edges };
    }

    // ── Module view: ONLY modules in selected phase (Snake Grid) ──
    if (activePhaseId) {
      const style = PHASE_STYLE[activePhaseId as keyof typeof PHASE_STYLE];
      const color = style?.color ?? "#e31e24";
      const modules = modulesInActivePhase;
      const startX = isMobile ? 20 : isTablet ? 40 : 60;
      const modGapX = isMobile ? 0 : isTablet ? 460 : 500;

      modules.forEach((mod, i) => {
        const slugs = mod.submodules.map((s) => s.slug);
        const rawStatus = getModuleStatus(mod.id, allModuleIds, slugs, getSlugs);
        const progress = getModuleProgressPercent(mod.id, slugs);
        const status = isPaymentVerified && rawStatus === "locked" ? "active" : rawStatus;
        const locked = isPaymentVerified ? false : (status === "locked");

        const row = Math.floor(i / 2);
        const col = isMobile ? 0 : i % 2;
        const yRow = isMobile ? i : row;

        nodes.push({
          id: `module-${mod.id}`,
          type: "moduleCard",
          position: { x: startX + col * modGapX, y: yRow * moduleGapY },
          data: {
            module: mod,
            phaseId: activePhaseId,
            color,
            status,
            progress,
            locked,
            active: false,
            dimmed: false,
            onSelect: () => {
              if (!locked) {
                setModule(mod.id);
              }
            },
            onPlayVideo: setPlayingModule,
          } satisfies ModuleNodeVisual,
          draggable: false,
        });

        // No arrows between modules per user request
      });

      return { nodes, edges };
    }

    // ── Phase view: 2x2 snake grid ──
    const phaseGapX = isMobile ? cardW + 24 : isTablet ? 420 : 500;
    const phaseGapY = isMobile ? 240 : 260;

    for (let i = 0; i < phaseOrder.length; i++) {
      const phaseId = phaseOrder[i]!;
      const style = PHASE_STYLE[phaseId as keyof typeof PHASE_STYLE];
      const phase = phaseById.get(phaseId);
      const modulesCount = phase ? (Number(phase.realmodulecount) || phase.modules.length || phase.moduleCount || 0) : 0;

      const col = isMobile ? 0 : (i === 0 || i === 3 ? 0 : 1);
      const row = isMobile ? i : (i < 2 ? 0 : 1);

      nodes.push({
        id: `phase-${phaseId}`,
        type: "phaseCard",
        position: {
          x: col * phaseGapX,
          y: row * phaseGapY,
        },
        data: {
          phaseId,
          title: phase?.title ?? phaseId,
          color: style?.color ?? "#e31e24",
          active: false,
          dimmed: false,
          modulesCount,
          onSelect: () => setPhase(phaseId),
        } satisfies PhaseNodeVisual & { onSelect: () => void },
        draggable: false,
      });
    }

    if (!isMobile) {
      const edgeStyle = { stroke: "#e31e24", strokeWidth: 3, opacity: 0.6 };
      const markerEnd = { type: MarkerType.ArrowClosed, color: "#e31e24", width: 12, height: 12 };

      // Phase 1 -> Phase 2
      edges.push({
        id: `e-phase-0`,
        source: `phase-${phaseOrder[0]}`,
        target: `phase-${phaseOrder[1]}`,
        sourceHandle: "right-source",
        targetHandle: "left-target",
        type: "smoothstep",
        animated: true,
        style: edgeStyle,
        markerEnd,
      });
      // Phase 2 -> Phase 3
      edges.push({
        id: `e-phase-1`,
        source: `phase-${phaseOrder[1]}`,
        target: `phase-${phaseOrder[2]}`,
        sourceHandle: "bottom-source",
        targetHandle: "top-target",
        type: "smoothstep",
        animated: true,
        style: edgeStyle,
        markerEnd,
      });
      // Phase 3 -> Phase 4
      edges.push({
        id: `e-phase-2`,
        source: `phase-${phaseOrder[2]}`,
        target: `phase-${phaseOrder[3]}`,
        sourceHandle: "left-source",
        targetHandle: "right-target",
        type: "smoothstep",
        animated: true,
        style: edgeStyle,
        markerEnd,
      });
    }

    return { nodes, edges };
  }, [
    activePhaseId,
    activeModuleId,
    activeSubmoduleSlug,
    modulesInActivePhase,
    curriculum,
    isLight,
    isMobile,
    isTablet,
    phaseById,
    setPhase,
    setModule,
    setSubmodule,
    activeModule,
    isPaymentVerified,
    setPlayingModule
  ]);

  const { nodes, edges } = nodesAndEdges;

  const translateExtent = useMemo(() => {
    if (!nodes.length) return undefined;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach((n) => {
      minX = Math.min(minX, n.position.x);
      minY = Math.min(minY, n.position.y);
      maxX = Math.max(maxX, n.position.x + (isMobile ? 320 : 380));
      maxY = Math.max(maxY, n.position.y + (isMobile ? 240 : 280));
    });
    const padX = isMobile ? 180 : 320;
    const padY = isMobile ? 180 : 320;
    return [
      [minX - padX, minY - padY],
      [maxX + padX, maxY + padY],
    ] as [[number, number], [number, number]];
  }, [nodes, isMobile]);

  const graphHeight = useMemo(() => {
    if (activeModuleId && activeModule) {
      const subCount = nodes.filter((n) => n.type === "subChip").length;
      return Math.max(480, 220 + subCount * (isMobile ? 150 : 160));
    }
    if (activePhaseId) {
      const count = modulesInActivePhase.length;
      if (activePhaseId === "phase-3") {
        const rows = isMobile ? count : Math.ceil(count / 2);
        return Math.max(640, rows * (isMobile ? 200 : 180) + 80);
      }
      return isMobile ? Math.max(520, count * 220 + 80) : 640;
    }
    return isMobile ? 880 : 640;
  }, [activeModuleId, activeModule, activePhaseId, modulesInActivePhase.length, isMobile, nodes]);

  const targetFitIds = useMemo(() => {
    if (activeModuleId && activeModule) {
      return [
        `module-${activeModuleId}`,
        ...nodes.filter((n) => n.type === "subChip").map((n) => n.id),
      ];
    }
    if (activePhaseId) {
      const moduleIds = curriculum.modules
        .filter((m) => m.phaseId === activePhaseId)
        .map((m) => `module-${m.id}`);
      return moduleIds;
    }
    return curriculum.phases.map((p) => `phase-${p.id}`);
  }, [activeSubmoduleSlug, activeModuleId, activePhaseId, curriculum.phases, curriculum.modules, activeModule, nodes]);

  const nodeTypes = useMemo(
    () => ({
      phaseCard: PhaseCardNode,
      moduleCard: ModuleCardNode,
      subChip: SubmoduleChipNode,
    }),
    []
  );

  const phaseTitle = activePhase?.title;
  const moduleTitle = activeModule?.title;
  const subTitle = activeSubmodule ? getCardSubmoduleTitle(activeSubmodule.title) : undefined;

  const activeSubIndex =
    activeModule && activeSubmodule
      ? activeModule.submodules.findIndex((s) => s.slug === activeSubmodule.slug)
      : -1;

  const activeModuleStatus = activeModule
    ? (isPaymentVerified
      ? "active"
      : getModuleStatus(
        activeModule.id,
        curriculum.modules.map((m) => m.id),
        activeModule.submodules.map((s) => s.slug),
        (id) => curriculum.modules.find((mm) => String(mm.id) === String(id))?.submodules.map((s) => s.slug) ?? []
      ))
    : null;

  const moduleLocked = isPaymentVerified ? false : (activeModuleStatus === "locked");

  const lastUnlockedIndex = useMemo(() => {
    if (!activeModule) return -1;
    let lastIdx = -1;
    activeModule.submodules.forEach((sub, i) => {
      const locked = isPaymentVerified ? false : isSubmoduleLocked(moduleLocked, i, activeModule.id, activeModule.submodules);
      if (!locked) {
        lastIdx = i;
      }
    });
    return lastIdx;
  }, [activeModule, moduleLocked, isPaymentVerified]);

  const subProgressPct =
    activeModule && activeSubmodule
      ? computeProgressPctForSubmodule(activeModule.id, activeSubmodule.slug)
      : 0;

  const activeSubProgress = useMemo(() => {
    if (!activeModule || !activeSubmodule) return null;
    return getSubmoduleProgress(activeModule.id, activeSubmodule.slug);
  }, [activeModule, activeSubmodule]);

  const subLocked =
    activeModule && activeSubmodule
      ? (isPaymentVerified
        ? false
        : isSubmoduleLocked(
          moduleLocked,
          activeModule.submodules.findIndex((s) => s.slug === activeSubmodule.slug),
          activeModule.id,
          activeModule.submodules
        ))
      : false;

  const detailCta = useMemo(() => {
    if (!activeModule || !activeSubmodule) return null;
    const canOpen = !subLocked;
    const lessonHref = `/module/${activeModule.id}/${activeSubmodule.slug}`;
    const assessmentHref = `/module/${activeModule.id}/${activeSubmodule.slug}/assessment`;
    const hasAssessment = activeSubmodule.hasAssessment;
    return { canOpen, lessonHref, assessmentHref, hasAssessment };
  }, [activeModule, activeSubmodule, subLocked]);

  const particles = useMemo(() => {
    // Deterministic positions (avoid Math.random during SSR)
    const base: Array<[number, number, number, number]> = [
      [8, 22, 4, 0.0],
      [18, 58, 3, 0.3],
      [28, 18, 2, 0.7],
      [38, 66, 3, 0.1],
      [48, 28, 2, 0.55],
      [58, 62, 4, 0.2],
      [68, 22, 3, 0.8],
      [76, 54, 2, 0.45],
      [84, 24, 4, 0.25],
      [10, 72, 2, 0.6],
      [24, 44, 3, 0.15],
      [40, 12, 2, 0.9],
      [62, 34, 3, 0.4],
      [74, 10, 2, 0.7],
      [90, 46, 3, 0.33],
      [6, 38, 4, 0.22],
    ];

    return base.map(([leftPct, topPct, size, delay], i) => ({
      id: `p-${i}`,
      leftPct,
      topPct,
      size,
      delay,
    }));
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border)] border-t-mst-red" />
          <p className="text-sm font-semibold text-[var(--text-muted)]">
            Loading learning roadmap…
          </p>
        </div>
      </div>
    );
  }

  // Student ID verification only applies to the student track, but
  // payment verification gates every paid plan (course-only, validator, web3 enthusiast, etc).
  const isStudentOrValidatorRole =
    userProfile?.role?.toLowerCase() === "student";

  return (
    <div
      className="relative min-h-[calc(100vh-4rem)] bg-[var(--bg)] overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      <ModuleVideoModal
        open={Boolean(playingModule)}
        onClose={() => setPlayingModule(null)}
        videoUrl={playingModule?.videoUrl || ""}
        title={playingModule ? `Module ${playingModule.index ?? playingModule.id}: ${playingModule.title}` : ""}
      />
      {/* cinematic background */}
      <div
        className="pointer-events-none absolute inset-0 bg-grid opacity-60"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            isLight
              ? "radial-gradient(ellipse 60% 45% at 30% 20%, rgba(59,130,246,0.18), transparent 60%), radial-gradient(ellipse 50% 40% at 70% 70%, rgba(168,85,247,0.12), transparent 60%)"
              : "radial-gradient(ellipse 60% 45% at 30% 20%, rgba(59,130,246,0.22), transparent 60%), radial-gradient(ellipse 50% 40% at 70% 70%, rgba(168,85,247,0.14), transparent 60%)",
          transform: `translate(${(mouse.x - 0.5) * 18}px, ${(mouse.y - 0.5) * 14}px)`,
          transition: "transform 120ms ease-out",
        }}
        aria-hidden
      />

      {/* floating particles */}
      {particles.map((p) => (
        <motion.span
          key={p.id}
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{
            left: `${p.leftPct}%`,
            top: `${p.topPct}%`,
            width: p.size,
            height: p.size,
            background: isLight ? "rgba(59,130,246,0.18)" : "rgba(168,85,247,0.22)",
            boxShadow: isLight
              ? "0 0 18px rgba(59,130,246,0.25)"
              : "0 0 18px rgba(168,85,247,0.25)",
          }}
          initial={{ opacity: 0, y: 10, scale: 0.8 }}
          animate={{ opacity: 0.85, y: [10, -18, 8], scale: [0.85, 1.1, 0.95] }}
          transition={{
            duration: 6.5 + p.delay,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Hero strip */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-5">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-[var(--border)] p-[1px]"
        >
          <div
            className="absolute inset-0 animate-[shimmer-slide_4s_linear_infinite] opacity-80"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(168,85,247,0.45), rgba(59,130,246,0.45), rgba(227,30,36,0.5), transparent)",
              backgroundSize: "200% 100%",
            }}
          />
          <div className="relative rounded-[15px] bg-[var(--surface)]/85 px-5 py-4 backdrop-blur-md sm:px-6 sm:py-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-mst-red">
                  Academy Roadmap
                </p>
                <h1 className="text-xl font-black text-[var(--text)] sm:text-2xl">
                  <span className="text-gradient-red">4 Phases</span> · 21 Modules · Your Path
                </h1>
                <p className="mt-1 text-xs text-[var(--text-muted)] sm:text-sm">
                  Tap a phase → pick a module → open lessons.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="flex items-start justify-between gap-4">
          <Breadcrumb
            phaseTitle={phaseTitle}
            moduleTitle={moduleTitle}
            subTitle={subTitle}
            onResetAll={resetAll}
            onBackPhase={() => {
              backToPhase();
            }}
            onBackModule={() => {
              backToModule();
            }}
          />

          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 px-3 py-2 text-xs font-bold text-[var(--text-muted)] backdrop-blur-md">
              <Flame className="h-4 w-4 text-orange-500" />
              XP + streak
            </span>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-mst-red to-red-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-mst-red/20 transition hover:brightness-110"
            >
              <Trophy className="h-4 w-4" />
              Leaderboard
            </Link>
          </div>
        </div>
      </div>

      {showTopVerificationBanner && (
        <div className="relative z-10 mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          {!isPaymentVerified ? (
            (!userProfile.transactionId || !userProfile.transactionId.trim()) && !hasSubmittedPayment ? (
              <div className="flex items-start gap-3.5 rounded-2xl border p-4 text-xs font-semibold backdrop-blur-md" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                <div className="flex-1">
                  <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Payment Pending</p>
                  <p className="mt-1 leading-relaxed" style={{ color: '#e31e24' }}>Complete your payment to unlock the full curriculum.</p>
                  <button
                    type="button"
                    onClick={openPaymentModal}
                    className="mt-2 rounded-lg bg-mst-red px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 cursor-pointer"
                  >
                    Pay Now
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3.5 rounded-2xl border p-4 text-xs font-semibold backdrop-blur-md" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                <div>
                  <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Payment Verification Pending</p>
                  <p className="mt-1 leading-relaxed" style={{ color: '#e31e24' }}>We&apos;re verifying your payment in between working hours. Your curriculum will unlock once it&apos;s approved. Please ignore if already paid.</p>
                </div>
              </div>
            )
          ) : (userProfile.role?.toLowerCase() === "student" && (!userProfile.isStudentVerified || userProfile.studentRejectionNote)) ? (
            <div className="flex items-start gap-3.5 rounded-2xl border p-4 text-xs font-semibold backdrop-blur-md" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
              {userProfile.studentRejectionNote ? (
                <>
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                  <div>
                    <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Student Verification Rejected</p>
                    <p className="mt-1 leading-relaxed" style={{ color: '#e31e24' }}>
                      Your verification request was rejected. Reason: <span className="font-extrabold">{userProfile.studentRejectionNote}</span>. Please update your profile and re-upload your ID card.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Clock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                  <div>
                    <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Student Verification Pending</p>
                    <p className="mt-1 leading-relaxed" style={{ color: '#e31e24' }}>Please wait some time. Once admin student verification is complete, your curriculum will be unlocked.</p>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Interactive Content */}
      <div className="assignment-content">
        {/* Graph - viewport height so less scrolling */}
        <div className="relative z-10 mx-auto mt-4 max-w-7xl px-4 pb-8 sm:px-6">
          <div
            className="roadmap-graph-shell relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/30 backdrop-blur-md overflow-hidden"
            style={{
              height: needsVerification
                ? "auto"
                : (activePhaseId === "phase-3" && !activeModuleId
                  ? (isMobile ? "72vh" : "calc(100vh - 280px)")
                  : (isMobile
                    ? `min(72vh, ${graphHeight}px)`
                    : `min(calc(100vh - 280px), ${Math.max(graphHeight, 420)}px)`)),
            }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(168,85,247,0.12), transparent 70%)",
              }}
            />
            <div className="h-full w-full">
              {needsVerification ? (
                <div className="flex h-full items-start justify-center bg-[var(--surface)]/10 backdrop-blur-sm p-6 pt-20">
                  <div className="max-w-md w-full shadow-lg rounded-2xl">
                    {!isPaymentVerified ? (
                      (!userProfile.transactionId || !userProfile.transactionId.trim()) && !hasSubmittedPayment ? (
                        <div className="flex items-start gap-3.5 rounded-2xl border p-5 text-xs font-semibold backdrop-blur-md shadow-lg" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                          <div className="flex-1">
                            <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Payment Pending</p>
                            <p className="mt-1.5 leading-relaxed" style={{ color: '#e31e24' }}>Please complete your payment first to access the curriculum. Once paid, ensure your Transaction ID is updated in your profile settings.</p>
                            <button
                              type="button"
                              onClick={openPaymentModal}
                              className="mt-2 rounded-lg bg-mst-red px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 cursor-pointer"
                            >
                              Pay Now
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3.5 rounded-2xl border p-5 text-xs font-semibold backdrop-blur-md shadow-lg" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                          <Clock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                          <div>
                            <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Payment Verification Pending</p>
                            <p className="mt-1.5 leading-relaxed" style={{ color: '#e31e24' }}>Please wait some time. Once admin payment verification is complete, your curriculum will be unlocked.</p>
                          </div>
                        </div>
                      )
                    ) : (isStudentOrValidatorRole && (!userProfile.isStudentVerified || !!userProfile.studentRejectionNote)) ? (
                      userProfile.studentRejectionNote ? (
                        <div className="flex items-start gap-3.5 rounded-2xl border p-5 text-xs font-semibold backdrop-blur-md shadow-lg" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                          <div>
                            <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Student Verification Rejected</p>
                            <p className="mt-1.5 leading-relaxed" style={{ color: '#e31e24' }}>
                              Your verification request was rejected. Reason: <span className="font-extrabold">{userProfile.studentRejectionNote}</span>. Please update your profile and re-upload your ID card.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3.5 rounded-2xl border p-5 text-xs font-semibold backdrop-blur-md shadow-lg" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                          <Clock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#e31e24' }} />
                          <div>
                            <p className="font-bold text-sm" style={{ color: '#e31e24' }}>Student Verification Pending</p>
                            <p className="mt-1.5 leading-relaxed" style={{ color: '#e31e24' }}>Please wait some time. Once admin student verification is complete, your curriculum will be unlocked.</p>
                          </div>
                        </div>
                      )
                    ) : null}
                  </div>
                </div>
              ) : isFetchingSubmodules ? (
                <div className="flex h-full items-center justify-center bg-[var(--surface)]/10 backdrop-blur-sm">
                  <div className="flex flex-col items-center gap-4">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border)] border-t-mst-red" />
                    <p className="text-sm font-semibold text-[var(--text-muted)] animate-pulse">
                      Loading module content…
                    </p>
                  </div>
                </div>
              ) : (
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  nodeTypes={nodeTypes}
                  nodesDraggable={false}
                  panOnDrag={true}
                  panOnScroll={true}
                  zoomOnScroll={false}
                  zoomOnPinch={false}
                  zoomOnDoubleClick={false}
                  preventScrolling={false}
                  fitView={true}
                  fitViewOptions={{ padding: 0.12 }}
                  proOptions={{ hideAttribution: true }}
                  minZoom={0.25}
                  maxZoom={1.5}
                  translateExtent={translateExtent}
                >
                  <Background
                    color={isLight ? "#d1d5db" : "#1f2937"}
                    gap={28}
                    variant={BackgroundVariant.Dots}
                  />
                  <Controls
                    position="top-left"
                    className="!bg-white/70 !border-black/10 dark:!bg-[#111] !shadow-lg"
                    showInteractive={false}
                  />

                  <CameraController targetNodeIds={targetFitIds} />
                </ReactFlow>
              )}
            </div>
          </div>
          
        </div>

        {/* Detail panel */}
        <AnimatePresence>
          {activeModule && activeSubmodule && (
            <>
              <motion.aside
                key="detail"
                initial={{ opacity: 0, x: 30, y: 10 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={{ opacity: 0, x: 30, y: 10 }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
                className="fixed right-4 top-[6.5rem] z-[60] hidden h-[calc(100vh-8.5rem)] w-[390px] rounded-3xl border border-[var(--border)] bg-[var(--surface)]/75 backdrop-blur-md shadow-2xl sm:block"
              >
                <div className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                        {activeModule?.index || 1}.{activeSubIndex + 1}
                      </p>
                      <h3 className="mt-1 truncate text-lg font-black text-[var(--text)]">
                        {getCardSubmoduleTitle(activeSubmodule.title)}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={backToModule}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--text-muted)] transition hover:border-mst-red/40 hover:text-mst-red"
                    >
                      Back
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto px-5 py-4">
                    <div className="flex items-start gap-4">
                      <div className="mt-1">
                        <ProgressRing value={subProgressPct} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--text)]">
                          {subProgressPct === 100 ? "Completed" : "Progress"}
                        </p>
                        <p className="mt-1 text-sm text-[var(--text-muted)]">
                          Completion unlocks the next lesson once assessments are passed.
                        </p>

                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]/60 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                              Lessons
                            </p>
                            <p className="mt-1 text-sm font-black text-[var(--text)]">
                              {activeSubProgress?.lessonComplete ? "Done" : "Pending"}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]/60 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                              Assessment
                            </p>
                            <p className="mt-1 text-sm font-black text-[var(--text)]">
                              {activeSubProgress?.assessmentComplete
                                ? "Passed"
                                : (activeSubmodule?.hasAssessment === false ? "Not Required" : "Not yet")}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <p className="text-sm font-bold text-[var(--text)]">Description</p>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                        {activeSubmodule.subtitle?.trim()
                          ? activeSubmodule.subtitle
                          : "Focus lesson for this module. Open to see structured sections and complete the assessment."}
                      </p>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/70 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                            Duration
                          </p>
                          <p className="mt-1 text-sm font-black text-[var(--text)]">
                            ~30–45 mins
                          </p>
                        </div>
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/70 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                            Pass Rule
                          </p>
                          <p className="mt-1 text-sm font-black text-[var(--text)]">
                            {PASS_THRESHOLD}%+
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <p className="text-sm font-bold text-[var(--text)]">Resources</p>
                      <div className="mt-3 flex flex-col gap-2">
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]/50 p-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Lesson
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[var(--text)] flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-mst-red" />
                            Open content
                          </p>
                        </div>
                        {activeSubmodule.hasAssessment && (
                          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]/50 p-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                              Assessment
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[var(--text)] flex items-center gap-2">
                              <Trophy className="h-4 w-4 text-mst-red" />
                              Test & unlock
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border)] px-5 py-4">
                    <div className="flex flex-col gap-3">
                      <Link
                        href={`/module/${activeModule.id}/${activeSubmodule.slug}`}
                        className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition ${subLocked
                          ? "cursor-not-allowed bg-[var(--bg-muted)] text-[var(--text-muted)]"
                          : "bg-gradient-to-r from-mst-red to-red-600 text-white shadow-lg shadow-mst-red/20 hover:brightness-110"
                          }`}
                        aria-disabled={subLocked}
                        onClick={(e) => {
                          if (subLocked) e.preventDefault();
                        }}
                      >
                        <BookOpen className="h-4 w-4" />
                        {subLocked ? "Locked" : "Open Lesson"}
                      </Link>
                      {/* {detailCta?.hasAssessment && (
                        <Link
                          href={`/module/${activeModule.id}/${activeSubmodule.slug}/assessment`}
                          className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${subLocked
                            ? "cursor-not-allowed border-[var(--border)] text-[var(--text-muted)]"
                            : "border-mst-red/30 text-mst-red hover:bg-mst-red/10"
                            }`}
                          aria-disabled={subLocked}
                          onClick={(e) => {
                            if (subLocked) e.preventDefault();
                          }}
                        >
                          <Zap className="h-4 w-4" />
                          Start Assessment
                        </Link>
                      )} */}
                    </div>
                  </div>
                </div>
              </motion.aside>
              <motion.aside
                key="detail-mobile"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
                className="fixed inset-x-4 bottom-4 z-[60] sm:hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md shadow-2xl"
              >
                <div className="flex flex-col">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                        {activeModule?.index || 1}.{activeSubIndex + 1}
                      </p>
                      <h3 className="mt-1 truncate text-base font-black text-[var(--text)]">
                        {getCardSubmoduleTitle(activeSubmodule.title)}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={backToModule}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[11px] font-bold text-[var(--text-muted)] transition hover:border-mst-red/40 hover:text-mst-red"
                    >
                      Back
                    </button>
                  </div>

                  <div className="max-h-[52vh] overflow-auto px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        <ProgressRing value={subProgressPct} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text)]">Description</p>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                          {activeSubmodule.subtitle?.trim()
                            ? activeSubmodule.subtitle
                            : "Focus lesson for this module. Complete it to unlock the next node."}
                        </p>
                        <p className="mt-2 text-xs font-bold text-[var(--text-muted)]">
                          Duration: ~30–45 mins · Pass rule: {PASS_THRESHOLD}%+
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border)] px-4 py-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Link
                        href={`/module/${activeModule.id}/${activeSubmodule.slug}`}
                        className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition ${subLocked
                          ? "cursor-not-allowed bg-[var(--bg-muted)] text-[var(--text-muted)]"
                          : "bg-gradient-to-r from-mst-red to-red-600 text-white shadow-lg shadow-mst-red/20 hover:brightness-110"
                          }`}
                        aria-disabled={subLocked}
                        onClick={(e) => {
                          if (subLocked) e.preventDefault();
                        }}
                      >
                        <BookOpen className="h-4 w-4" />
                        {subLocked ? "Locked" : "Open"}
                      </Link>
                      {activeSubmodule.hasAssessment && (
                        <Link
                          href={`/module/${activeModule.id}/${activeSubmodule.slug}/assessment`}
                          className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition ${subLocked
                            ? "cursor-not-allowed border-[var(--border)] text-[var(--text-muted)]"
                            : "border-mst-red/30 text-mst-red hover:bg-mst-red/10"
                            }`}
                          aria-disabled={subLocked}
                          onClick={(e) => {
                            if (subLocked) e.preventDefault();
                          }}
                        >
                          <Zap className="h-4 w-4" />
                          Test
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>



      {isAllocationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] my-8">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-4 shrink-0">
              <h3 className="text-lg font-black text-[var(--text)]">
                Request Course Allocation
              </h3>
              <button
                onClick={() => setIsAllocationModalOpen(false)}
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--border)]/50 hover:text-[var(--text)] transition cursor-pointer"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-4 space-y-3.5 shrink-0 text-left">
              {/* Bank Details Card */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-sm text-left">
                <div className="flex items-center gap-3.5 mb-5">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border shadow-sm"
                    style={{ backgroundColor: '#eaf2ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
                  >
                    <Landmark className="h-6 w-6" strokeWidth={2.3} />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-[var(--text)] tracking-tight">
                      Bank Details
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Transfer the amount to the below account details
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-1">
                  {/* Field 1: ACCOUNT NAME */}
                  <div>
                    <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 mb-1">
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        ACCOUNT NAME
                      </span>
                    </div>
                    <p className="font-extrabold text-[var(--text)] text-xs sm:text-sm tracking-wide">
                      SMART ANGELOS FOUNDATION
                    </p>
                  </div>

                  {/* Field 2: ACCOUNT NUMBER */}
                  <div>
                    <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 mb-1">
                      <CreditCard className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        ACCOUNT NUMBER
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-mono font-extrabold text-[var(--text)] text-xs sm:text-sm whitespace-nowrap">
                        50200127643591
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyBank("50200127643591", "acc")}
                        className="inline-flex items-center justify-center shrink-0 text-gray-400 hover:text-[var(--text)] transition p-0.5 cursor-pointer"
                        title="Copy Account Number"
                      >
                        {copiedBankKey === "acc" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Field 3: IFSC CODE */}
                  <div>
                    <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 mb-1">
                      <QrCode className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        IFSC CODE
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-mono font-extrabold text-[var(--text)] text-xs sm:text-sm whitespace-nowrap">
                        HDFC0010222
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyBank("HDFC0010222", "ifsc")}
                        className="inline-flex items-center justify-center shrink-0 text-gray-400 hover:text-[var(--text)] transition p-0.5 cursor-pointer"
                        title="Copy IFSC Code"
                      >
                        {copiedBankKey === "ifsc" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Field 4: BANK & BRANCH */}
                  <div>
                    <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 mb-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        BANK & BRANCH
                      </span>
                    </div>
                    <p className="font-extrabold text-[var(--text)] text-xs sm:text-sm leading-snug">
                      Kiwale, Dist. Pune, Maharashtra 412101
                    </p>
                  </div>
                </div>
              </div>

              {/* Plan Summary Card - Reduced Size */}
              {(() => {
                const roleStr = (userProfile?.role || user?.role || "").toLowerCase().replace(/[-_\s]/g, "");
                let pricing = null;
                if (roleStr === "courseonly" || roleStr === "ojt") {
                  pricing = { name: "OJT", base: 4999 };
                } else if (roleStr === "workingprofessional" || roleStr === "web3enthusiast" || roleStr === "normal") {
                  pricing = { name: "Working Professional", base: 24999 };
                } else if (roleStr === "validator") {
                  pricing = { name: "Validator", base: 9999 };
                } else {
                  pricing = { name: "Student", base: 19999 };
                }

                const base = pricing.base;
                const discountPercent = apiDiscount !== null ? apiDiscount : 0;
                const discountAmount = (base * discountPercent) / 100;
                const discountedAmount = base - discountAmount;
                const gstAmount = discountedAmount * 0.18;
                const totalPayable = discountedAmount + gstAmount;

                return (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm text-left">
                    <div className="flex items-center gap-3 mb-2.5">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm"
                        style={{ backgroundColor: '#e6fbf7', color: '#0d9488', borderColor: '#99f6e4' }}
                      >
                        <FileText className="h-5 w-5" strokeWidth={2.3} />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-[var(--text)] tracking-tight">
                          Plan Summary
                        </h4>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Details of the selected program
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 md:gap-5">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-0.5">
                            PLAN
                          </span>
                          <span className="font-black text-xs sm:text-sm text-mst-red uppercase whitespace-nowrap">
                            {pricing.name}
                          </span>
                        </div>

                        <div className="h-7 w-px bg-[var(--border)] shrink-0" />

                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-0.5">
                            ROLE AMOUNT
                          </span>
                          <span className="font-extrabold text-xs sm:text-sm text-[var(--text)] whitespace-nowrap">
                            ₹{base.toLocaleString('en-IN')}
                          </span>
                        </div>

                        {discountPercent > 0 && (
                          <>
                            <div className="h-7 w-px bg-[var(--border)] shrink-0" />
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block mb-0.5 whitespace-nowrap">
                                DISCOUNT ({discountPercent}%)
                              </span>
                              <span className="font-extrabold text-xs sm:text-sm text-emerald-600 whitespace-nowrap">
                                -₹{discountAmount.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </>
                        )}

                        <div className="h-7 w-px bg-[var(--border)] shrink-0" />

                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-0.5 whitespace-nowrap">
                            GST (18%)
                          </span>
                          <span className="font-extrabold text-xs sm:text-sm text-[var(--text)] whitespace-nowrap">
                            +₹{gstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>

                      <div
                        className="w-full sm:w-auto shrink-0 rounded-xl border px-3.5 py-1.5 text-left sm:text-right"
                        style={{ backgroundColor: '#fff1f2', borderColor: '#fecdd3' }}
                      >
                        <span className="text-[9px] font-bold uppercase tracking-wider text-rose-500 block">
                          TOTAL AMOUNT
                        </span>
                        <span className="text-base sm:text-lg font-black text-mst-red tracking-tight block whitespace-nowrap">
                          ₹{totalPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <RazorpayPayButton
                        amountInPaise={Math.round(totalPayable * 100)}
                        description="Masterstroke Academy Course Enrollment"
                        prefill={{
                          name: userProfile?.fullName || user?.fullName || allocationForm.accountHolderName,
                          email: userProfile?.email || user?.email,
                          contact: userProfile?.phone || user?.phone,
                        }}
                        onSuccess={async (verifyResult) => {
                          setIsPaymentVerified(true);
                          setHasSubmittedPayment(true);
                          setIsAllocationModalOpen(false);
                          if (verifyResult?.success && verifyResult?.verified && verifyResult?.message) {
                            setPaymentSuccessData(verifyResult);
                          } else {
                            showPaymentToast("Payment verified successfully! Your curriculum is now unlocked.", "success");
                          }
                          await checkPaymentStatus();
                        }}
                        onError={(msg) => {
                          showPaymentToast(msg, "error");
                        }}
                      />
                    </div>
                  </div>
                );
              })()}

              <p className="text-center text-xs text-[var(--text-muted)] pt-1">
                Already paid? Fill in the transaction details below so we can verify it.
              </p>
            </div>

            <form onSubmit={handleAllocationSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Account Holder Name <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.accountHolderName}
                    onChange={(e) => handleAllocationFieldChange('accountHolderName', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.accountHolderName ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="Enter account holder name"
                  />
                  {allocationErrors.accountHolderName && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.accountHolderName}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Category <span className="text-mst-red">*</span>
                  </label>
                  <select
                    value={allocationForm.category}
                    onChange={(e) => handleAllocationFieldChange('category', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.category ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all text-[var(--text)]`}
                  >
                    <option value="">Select Category</option>
                    <option value="STUDENT">STUDENT</option>
                    <option value="VALIDATOR">VALIDATOR</option>
                    <option value="WORKING_PROFESSIONAL">WORKING PROFESSIONAL</option>
                    <option value="NON_VALIDATOR">NON VALIDATOR</option>
                  </select>
                  {allocationErrors.category && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.category}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Amount Paid <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="number"
                    value={allocationForm.amountPaid}
                    onChange={(e) => handleAllocationFieldChange('amountPaid', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.amountPaid ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="2999"
                  />
                  {allocationErrors.amountPaid && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.amountPaid}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Payment Date <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="date"
                    value={allocationForm.paymentDate}
                    onChange={(e) => handleAllocationFieldChange('paymentDate', e.target.value)}
                    max={(() => {
                      const d = new Date();
                      const year = d.getFullYear();
                      const month = String(d.getMonth() + 1).padStart(2, '0');
                      const day = String(d.getDate()).padStart(2, '0');
                      return `${year}-${month}-${day}`;
                    })()}
                    className={`w-full rounded-lg border ${allocationErrors.paymentDate ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                  />
                  {allocationErrors.paymentDate && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.paymentDate}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Transaction ID <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.transactionId}
                    onChange={(e) => handleAllocationFieldChange('transactionId', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.transactionId ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="UTR123456789"
                  />
                  {allocationErrors.transactionId && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.transactionId}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Payment Method <span className="text-mst-red">*</span>
                  </label>
                  <select
                    value={allocationForm.paymentMethod}
                    onChange={(e) => handleAllocationFieldChange('paymentMethod', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.paymentMethod ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all text-[var(--text)]`}
                  >
                    <option value="">Select Method</option>
                    <option value="UPI">UPI</option>
                    <option value="Online">Online</option>
                    {/* <option value="Net Banking">Net Banking</option>
                    <option value="Bank Transfer">Bank Transfer</option> */}
                  </select>
                  {allocationErrors.paymentMethod && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.paymentMethod}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Address Line 1 <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.addressLine1}
                    onChange={(e) => handleAllocationFieldChange('addressLine1', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.addressLine1 ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="123 Main Road"
                  />
                  {allocationErrors.addressLine1 && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.addressLine1}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Address Line 2
                  </label>
                  <input
                    type="text"
                    value={allocationForm.addressLine2}
                    onChange={(e) => handleAllocationFieldChange('addressLine2', e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all"
                    placeholder="Near Central Mall"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    City <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.city}
                    onChange={(e) => handleAllocationFieldChange('city', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.city ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="Mumbai"
                  />
                  {allocationErrors.city && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.city}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    District <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.district}
                    onChange={(e) => handleAllocationFieldChange('district', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.district ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="Mumbai Suburban"
                  />
                  {allocationErrors.district && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.district}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    State <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.state}
                    onChange={(e) => handleAllocationFieldChange('state', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.state ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="Maharashtra"
                  />
                  {allocationErrors.state && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.state}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Pincode <span className="text-mst-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={allocationForm.pincode}
                    onChange={(e) => handleAllocationFieldChange('pincode', e.target.value)}
                    className={`w-full rounded-lg border ${allocationErrors.pincode ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                    placeholder="400001"
                  />
                  {allocationErrors.pincode && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.pincode}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                  Country <span className="text-mst-red">*</span>
                </label>
                <input
                  type="text"
                  value={allocationForm.country}
                  onChange={(e) => handleAllocationFieldChange('country', e.target.value)}
                  className={`w-full rounded-lg border ${allocationErrors.country ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all`}
                  placeholder="India"
                />
                {allocationErrors.country && (
                  <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.country}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Upload payment screenshot (Max 5MB) <span className="text-mst-red">*</span>
                  </label>
                  <div className={`flex items-center gap-3 w-full min-w-0 rounded-lg border ${allocationErrors.paymentScreenshotUrl ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-1.5`}>
                    <label
                      htmlFor="learnScreenshotUploadInput"
                      className="cursor-pointer rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[10px] font-bold text-[var(--text)] hover:bg-[var(--border)] transition-all shrink-0 shadow-sm"
                    >
                      Choose File
                    </label>
                    <span className="text-[10px] text-[var(--text-muted)] min-w-0 flex-1 truncate">
                      {screenshotFileName ? screenshotFileName : "No file chosen"}
                    </span>
                    <input
                      id="learnScreenshotUploadInput"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleScreenshotUpload}
                    />
                  </div>
                  {allocationErrors.paymentScreenshotUrl && (
                    <p className="mt-0.5 text-[10px] text-red-500">{allocationErrors.paymentScreenshotUrl}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--text)]">
                    Additional Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={allocationForm.additionalNotes}
                    onChange={(e) => handleAllocationFieldChange('additionalNotes', e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-2 text-xs text-[var(--text)] focus:border-mst-red focus:outline-none transition-all"
                    placeholder="Payment completed successfully"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)] shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAllocationModalOpen(false)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAllocation}
                  className="rounded-xl bg-mst-red hover:bg-red-700 px-5 py-2 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingAllocation ? 'Submitting...' : 'Request Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PaymentSuccessModal
        data={paymentSuccessData}
        onClose={() => setPaymentSuccessData(null)}
      />

      {paymentToast && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md transition-all duration-300 ${paymentToast.type === "success"
          ? "border-green-500/30 bg-emerald-950/95 text-emerald-400"
          : "border-red-500/30 bg-red-950/95 text-red-400"
          }`}>
          <AlertCircle className="h-5 w-5" />
          <span className="text-sm font-extrabold">{paymentToast.message}</span>
        </div>
      )}
    </div>
  );
}
