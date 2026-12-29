"use client";

import { useAuth } from "@/components/AuthProvider";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { Curriculum } from "@/lib/types";
import { canAccessDashboard, roleLabel } from "@/lib/auth";
import { computeStudentAnalytics } from "@/lib/student-analytics";
import { RazorpayPayButton } from "@/components/payment/RazorpayPayButton";
import { PaymentSuccessModal, type PaymentSuccessData } from "@/components/payment/PaymentSuccessModal";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Flame,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Play,
  Sparkles,
  Target,
  Trophy,
  TreePine,
  Zap,
  Shield,
  TrendingUp,
  Award,
  Clock,
  Gift,
  Copy,
  Wallet,
  CheckCircle2,
  User,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Users,
  AlertCircle,
  Menu,
  X,
  Lock,
  Building2,
  Check,
  Landmark,
  CreditCard,
  QrCode,
  MapPin,
  FileText,
} from "lucide-react";
import { StudentProfile } from "@/components/dashboard/StudentProfile";
import { ReferAndEarnTab } from "@/components/dashboard/ReferAndEarnTab";
import { SubmissionProgressTab } from "@/components/dashboard/SubmissionProgressTab";


function PlaceholderTab({ title, icon: Icon, description }: { title: string; icon: any; description: string }) {
  return (
    <div className="relative flex flex-col items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center shadow-sm min-h-[400px] overflow-hidden">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-mst-red/5 blur-3xl pointer-events-none" />
      <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-orange-500/5 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-mst-red/30 bg-mst-red/10 px-3 py-1 text-xs font-bold text-mst-red uppercase tracking-wider animate-pulse">
          <span className="h-1.5 w-1.5 rounded-full bg-mst-red animate-ping" />
          Coming Soon
        </div>

        <div className="rounded-2xl bg-mst-red/10 p-4 transition-transform duration-300 hover:scale-105">
          <Icon className="h-10 w-10 text-mst-red" />
        </div>

        <h2 className="mt-6 text-2xl font-black text-[var(--text)]">{title}</h2>
        <p className="mt-3 max-w-sm text-sm text-[var(--text-muted)] leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

function GlassCard({
  children,
  className = "",
  glow,
}: {
  children: React.ReactNode;
  className?: string;
  glow?: string;
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-[var(--surface)] to-[var(--surface)]/60 p-6 backdrop-blur-2xl shadow-[0_8px_40px_rgba(0,0,0,0.04)] transition-all duration-500 hover:-translate-y-2 hover:border-mst-red/30 hover:shadow-[0_12px_40px_rgba(227,30,36,0.12)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.1)] ${className}`}
      style={glow ? { boxShadow: `0 0 40px ${glow}` } : undefined}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-mst-red/10 opacity-30 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function Gauge({ value, label, color }: { value: number; label: string; color: string }) {
  const r = 36;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;
  return (
    <div className="flex flex-col items-center">
      <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
        <circle cx="44" cy="44" r={r} stroke="var(--border)" strokeWidth="8" fill="none" />
        <circle
          cx="44"
          cy="44"
          r={r}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
        />
      </svg>
      <p className="-mt-12 text-lg font-black text-[var(--text)]">{value}%</p>
      <p className="mt-8 text-center text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </p>
    </div>
  );
}

export function StudentCommandCenter({ curriculum }: { curriculum: Curriculum }) {
  const router = useRouter();
  const { user, ready, logout, isAdmin } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [userDiscount, setUserDiscount] = useState<number>(0);

  const [isAllocationModalOpen, setIsAllocationModalOpen] = useState(false);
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
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [showRegPopup, setShowRegPopup] = useState(false);
  const [showPostLoginPaymentPopup, setShowPostLoginPaymentPopup] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState<PaymentSuccessData | null>(null);
  const [copiedBankKey, setCopiedBankKey] = useState<string | null>(null);

  const handleCopyBank = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedBankKey(key);
    setTimeout(() => setCopiedBankKey(null), 2000);
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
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
      setPaymentScreenshotFile(file);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const rawBase64 = reader.result as string;
        try {
          const compressedBase64 = await compressImage(rawBase64);
          setAllocationForm(prev => ({
            ...prev,
            paymentScreenshotUrl: compressedBase64,
          }));
          setScreenshotFileName(file.name);
        } catch (err) {
          console.error("Compression failed, using raw base64:", err);
          setAllocationForm(prev => ({
            ...prev,
            paymentScreenshotUrl: rawBase64,
          }));
          setScreenshotFileName(file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAllocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isResubmit = allocationStatus?.status === "REJECTED" && !!allocationStatus.id;

    const errors: Record<string, string> = {};
    if (!allocationForm.accountHolderName.trim()) {
      errors.accountHolderName = "Account holder name is required";
    }

    // Determine category automatically based on logged-in user's role
    const userRole = user?.role?.toLowerCase() || "";
    let resolvedCategory = "NON_VALIDATOR";
    if (userRole === "student") {
      resolvedCategory = "STUDENT";
    } else if (userRole === "validator") {
      resolvedCategory = "VALIDATOR";
    } else if (
      userRole === "working_professional" ||
      userRole === "working professional" ||
      userRole === "normal" ||
      userRole === "workingprofessional"
    ) {
      resolvedCategory = "WORKING_PROFESSIONAL";
    } else {
      resolvedCategory = "NON_VALIDATOR";
    }

    if (!allocationForm.amountPaid || isNaN(Number(allocationForm.amountPaid)) || Number(allocationForm.amountPaid) <= 0) {
      errors.amountPaid = "Amount paid is required and must be greater than 0";
    }
    if (!allocationForm.paymentDate) {
      errors.paymentDate = "Payment date is required";
    }
    if (!allocationForm.transactionId.trim()) {
      errors.transactionId = "Transaction ID is required";
    }
    if (!allocationForm.paymentMethod) {
      errors.paymentMethod = "Payment method is required";
    }
    if (!allocationForm.addressLine1.trim()) {
      errors.addressLine1 = "Address line 1 is required";
    }
    if (!allocationForm.city.trim()) {
      errors.city = "City is required";
    }
    if (!allocationForm.district.trim()) {
      errors.district = "District is required";
    }
    if (!allocationForm.state.trim()) {
      errors.state = "State is required";
    }
    if (!allocationForm.pincode.trim()) {
      errors.pincode = "Pincode is required";
    }
    if (!allocationForm.country.trim()) {
      errors.country = "Country is required";
    }
    // On resubmit, keeping the previously uploaded screenshot is fine - the backend
    // falls back to the existing one when no new file is attached.
    const hasExistingScreenshot = isResubmit && !!allocationStatus?.paymentScreenshotUrl;
    if (!paymentScreenshotFile && !hasExistingScreenshot && !allocationForm.paymentScreenshotUrl.trim()) {
      errors.paymentScreenshotUrl = "Payment screenshot is required";
    }

    if (Object.keys(errors).length > 0) {
      setAllocationErrors(errors);
      return;
    }

    setAllocationErrors({});
    setIsSubmittingAllocation(true);

    const isDemoUser = Boolean(
      user?.id?.startsWith("demo-") ||
      user?.email?.toLowerCase().includes("demo") ||
      (user as any)?.isDemo
    );

    if (isDemoUser) {
      showToast(
        isResubmit ? "Payment resubmitted for review!" : "Course allocation request submitted successfully!",
        "success"
      );
      setAllocationStatus({
        id: "demo-purchase-001",
        status: "PENDING",
        rejectionNote: null,
        accountHolderName: allocationForm.accountHolderName,
        category: allocationForm.category,
        amountPaid: Number(allocationForm.amountPaid),
        paymentDate: allocationForm.paymentDate,
        transactionId: allocationForm.transactionId,
        paymentMethod: allocationForm.paymentMethod,
        paymentScreenshotUrl: allocationForm.paymentScreenshotUrl,
      });
      setIsAllocationModalOpen(false);
      setIsSubmittingAllocation(false);
      return;
    }

    try {
      const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
      let res: Response;

      if (isResubmit) {
        const formData = new FormData();
        formData.append("accountHolderName", allocationForm.accountHolderName);
        formData.append("category", allocationForm.category);
        formData.append("amountPaid", String(Number(allocationForm.amountPaid)));
        formData.append("paymentDate", new Date(allocationForm.paymentDate).toISOString());
        formData.append("transactionId", allocationForm.transactionId);
        formData.append("paymentMethod", allocationForm.paymentMethod);
        formData.append("addressLine1", allocationForm.addressLine1);
        formData.append("addressLine2", allocationForm.addressLine2);
        formData.append("city", allocationForm.city);
        formData.append("district", allocationForm.district);
        formData.append("state", allocationForm.state);
        formData.append("pincode", allocationForm.pincode);
        formData.append("country", allocationForm.country);
        if (allocationForm.additionalNotes.trim()) {
          formData.append("additionalNotes", allocationForm.additionalNotes.trim());
        }
        if (paymentScreenshotFile) {
          formData.append("paymentScreenshot", paymentScreenshotFile);
        }

        res = await fetch(`${baseURL}/api/node-purchase/${allocationStatus!.id}/resubmit`, {
          method: "PATCH",
          credentials: "include",
          body: formData,
        });
      } else {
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

        res = await fetch(`${baseURL}/api/node-purchase`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        showToast(
          isResubmit ? "Payment resubmitted for review!" : "Course allocation request submitted successfully!",
          "success"
        );
        if (isResubmit) {
          setAllocationStatus((prev) => (prev ? { ...prev, status: "PENDING", rejectionNote: null } : prev));
        } else {
          try {
            const resData = await res.json();
            const latest = resData.purchase || resData.data || resData;
            if (latest) {
              setAllocationStatus({
                id: latest._id || latest.id,
                status: latest.status || "PENDING",
                rejectionNote: latest.rejectionNote,
                accountHolderName: latest.accountHolderName,
                category: latest.category,
                amountPaid: latest.amountPaid,
                paymentDate: latest.paymentDate,
                transactionId: latest.transactionId,
                paymentMethod: latest.paymentMethod,
                additionalNotes: latest.additionalNotes,
                paymentScreenshotUrl: latest.paymentScreenshotUrl,
                address: latest.address,
              });
            } else {
              setAllocationStatus({
                id: "",
                status: "PENDING",
              });
            }
          } catch (e) {
            console.error("Failed to parse node-purchase response:", e);
            setAllocationStatus({
              id: "",
              status: "PENDING",
            });
          }
        }
        setPaymentProfile({
          isPaymentVerified: false,
          hasTransactionId: true,
        });
        setIsAllocationModalOpen(false);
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
        setPaymentScreenshotFile(null);
      } else {
        let errMsg = isResubmit ? "Failed to resubmit payment" : "Failed to submit course allocation request";
        if (res.status === 400) errMsg = "This payment has already been approved and can no longer be edited.";
        else if (res.status === 403) errMsg = "You don't have permission to resubmit this payment.";
        else if (res.status === 404) errMsg = "This payment request could not be found.";
        try {
          const errData = await res.json();
          errMsg = errData.message || errData.error || errMsg;
        } catch (_) { }
        showToast(errMsg, "error");
      }
    } catch (err: any) {
      console.error("API Error:", err);
      showToast(err?.message || "Failed to submit request", "error");
    } finally {
      setIsSubmittingAllocation(false);
    }
  };

  const openPaymentModal = () => {
    if (!user) {
      setIsAllocationModalOpen(true);
      return;
    }
    const categoryByRole: Record<string, string> = {
      student: "STUDENT",
      validator: "VALIDATOR",
      "working-professional": "WORKING_PROFESSIONAL",
      working_professional: "WORKING_PROFESSIONAL",
      "non-validator": "NON_VALIDATOR",
      course_only: "NON_VALIDATOR",
    };

    if (allocationStatus?.status === "REJECTED") {
      // Resubmitting: prefill with the rejected request's own details so the
      // user only has to fix whatever caused the rejection.
      setAllocationForm({
        accountHolderName: allocationStatus.accountHolderName || user.fullName,
        category: allocationStatus.category || categoryByRole[(user.backendRole || user.role || "").toLowerCase()] || "",
        amountPaid: allocationStatus.amountPaid != null ? String(allocationStatus.amountPaid) : "",
        paymentDate: allocationStatus.paymentDate ? allocationStatus.paymentDate.slice(0, 10) : "",
        transactionId: allocationStatus.transactionId || "",
        paymentMethod: allocationStatus.paymentMethod || "",
        paymentScreenshotUrl: allocationStatus.paymentScreenshotUrl || "",
        additionalNotes: allocationStatus.additionalNotes || "",
        addressLine1: allocationStatus.address?.addressLine1 || "",
        addressLine2: allocationStatus.address?.addressLine2 || "",
        city: allocationStatus.address?.city || "",
        district: allocationStatus.address?.district || "",
        state: allocationStatus.address?.state || "",
        pincode: allocationStatus.address?.pincode || "",
        country: allocationStatus.address?.country || "",
      });
      setScreenshotFileName(allocationStatus.paymentScreenshotUrl ? "Existing screenshot on file" : "");
      setPaymentScreenshotFile(null);
    } else {
      setAllocationForm((prev) => ({
        ...prev,
        accountHolderName: prev.accountHolderName || user.fullName,
        category: prev.category || categoryByRole[(user.backendRole || user.role || "").toLowerCase()] || "",
      }));
    }
    setIsAllocationModalOpen(true);
  };

  const handleClaimCertificate = async () => {
    if (isClaiming) return;
    setIsClaiming(true);

    try {
      const image = new Image();
      image.src = "/Base_image/Certificate_of_Completion_.webp";
      image.onload = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth || 800;
        canvas.height = image.naturalHeight || 560;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(image, 0, 0);
          const displayName = user?.fullName || (user as any)?.name || (user as any)?.fullName || "Student";
          const fontSize = Math.round(canvas.height * 0.055);
          ctx.font = `bold ${fontSize}px 'Outfit', 'Inter', Arial, Helvetica, sans-serif`;
          ctx.fillStyle = "#1e1b4b";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          // Draw the exact registered name from profile
          ctx.fillText(displayName, canvas.width / 2, canvas.height * 0.445);

          canvas.toBlob(async (blob) => {
            if (blob) {
              const formData = new FormData();
              formData.append("certificate", blob, `${displayName.replace(/\s+/g, '_')}_certificate.webp`);

              try {
                const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
                const token = typeof window !== "undefined" ? localStorage.getItem("admin-token") : null;
                const headers: Record<string, string> = {};
                if (token) {
                  headers["Authorization"] = `Bearer ${token}`;
                }

                const response = await fetch(`${baseURL}/api/me/certificate`, {
                  method: "PATCH",
                  headers,
                  body: formData,
                  credentials: "include",
                });

                if (response.ok) {
                  const data = await response.json();
                  setClaimedCertificate(data.certificateImage);
                  setClaimedCertificateTxHash(data.certificateTxHash || null);
                  showToast("Certificate claimed successfully and sent to your email!", "success");
                  setIsClaimModalOpen(true);
                } else {
                  console.error("Failed to upload certificate");
                  showToast("Failed to save certificate on server", "error");
                }
              } catch (error) {
                console.error("Error uploading certificate:", error);
                showToast("Server connection error while claiming certificate", "error");
              } finally {
                setIsClaiming(false);
              }
            } else {
              showToast("Failed to generate certificate image content", "error");
              setIsClaiming(false);
            }
          }, "image/webp");
        } else {
          showToast("Failed to configure certificate generator context", "error");
          setIsClaiming(false);
        }
      };
      image.onerror = () => {
        showToast("Failed to load certificate template image", "error");
        setIsClaiming(false);
      };
    } catch (err) {
      console.error("Claim certificate error:", err);
      showToast("An unexpected error occurred", "error");
      setIsClaiming(false);
    }
  };

  const handleDownloadCertificate = async (certPath: string) => {
    try {
      showToast("Downloading your certificate...", "success");
      const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
      const url = `${baseURL}/${certPath}`;
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      const baseName = certPath.split("/").pop() || "certificate.webp";
      link.setAttribute("download", baseName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Failed to download certificate:", err);
      const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
      window.open(`${baseURL}/${certPath}`, "_blank");
    }
  };

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash === "#progress") return "progress";
      if (hash === "#profile") return "profile";
      if (hash === "#refer") return "refer";
      if (hash === "#submissions") return "submissions";
      if (hash === "#learning-tree" || hash === "#tree" || hash === "#learn") return "learning-tree";
    }
    return "overview";
  });
  const [monthOffset, setMonthOffset] = useState(0);
  const [basePath, setBasePath] = useState("/dashboard/student");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBasePath(window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === "#progress") setActiveTab("progress");
      else if (hash === "#profile") setActiveTab("profile");
      else if (hash === "#refer") setActiveTab("refer");
      else if (hash === "#submissions") setActiveTab("submissions");
      else if (hash.includes("learn") || hash.includes("tree")) {
        window.location.href = "/learn";
      }
      else setActiveTab("overview");
    };

    if (typeof window !== "undefined" && (window.location.hash.includes("learn") || window.location.hash.includes("tree"))) {
      window.location.href = "/learn";
      return;
    }

    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (typeof window !== "undefined" && user) {
      const shouldShowPayment = localStorage.getItem("showPostLoginPaymentPopup");
      if (shouldShowPayment === "true") {
        localStorage.removeItem("showPostLoginPaymentPopup");
        localStorage.removeItem("justRegisteredCompleted");
        setShowPostLoginPaymentPopup(true);
        return;
      }
      const isNewReg = localStorage.getItem("justRegisteredCompleted");
      if (isNewReg === "true") {
        setShowRegPopup(true);
      }
    }
  }, [user]);

  const handleCompleteProfileClick = () => {
    localStorage.removeItem("justRegisteredCompleted");
    setShowRegPopup(false);
    setActiveTab("profile");
    window.location.hash = "#profile";
  };

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login?role=student");
      return;
    }
    if (!canAccessDashboard("student") && !canAccessDashboard("validator") && !canAccessDashboard("working-professional") && !canAccessDashboard("non-validator")) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  const [apiData, setApiData] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [leaderboardRank, setLeaderboardRank] = useState<number | null>(null);
  const [certEligibility, setCertEligibility] = useState<{
    isCertificateEligible: boolean;
    completedSubmodules: number;
    totalSubmodules: number;
    remainingSubmodules: number;
  } | null>(null);
  const [loadingCert, setLoadingCert] = useState(true);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [claimedCertificate, setClaimedCertificate] = useState<string | null>(null);
  const [claimedCertificateTxHash, setClaimedCertificateTxHash] = useState<string | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);
  const [paymentProfile, setPaymentProfile] = useState<{
    isPaymentVerified: boolean;
    hasTransactionId: boolean;
  } | null>(null);
  const [liveRole, setLiveRole] = useState<string | null>(null);
  const [allocationStatus, setAllocationStatus] = useState<{
    id: string;
    status: string;
    rejectionNote?: string | null;
    accountHolderName?: string;
    category?: string;
    amountPaid?: number;
    paymentDate?: string;
    transactionId?: string;
    paymentMethod?: string;
    additionalNotes?: string;
    paymentScreenshotUrl?: string;
    address?: {
      addressLine1?: string;
      addressLine2?: string;
      city?: string;
      district?: string;
      state?: string;
      pincode?: string;
      country?: string;
    };
  } | null>(null);
  const [paymentScreenshotFile, setPaymentScreenshotFile] = useState<File | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    const fetchDashboardData = async () => {
      const isDemoUser = Boolean(
        user?.id?.startsWith("demo-") ||
        user?.email?.toLowerCase().includes("demo") ||
        (user as any)?.isDemo
      );

      if (isDemoUser) {
        const activityDates: { date: string; activityCount: number }[] = [];
        const now = new Date();
        for (let i = 13; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          activityDates.push({
            date: d.toISOString().slice(0, 10),
            activityCount: (i % 3) + 2,
          });
        }

        setApiData({
          courseProgress: {
            progressPercentage: 75,
            completedModules: 3,
            totalModules: 21,
            completedModuleIds: [1, 2, 3],
            unlockedModuleIds: [1, 2, 3, 4],
          },
          averageScore: 88,
          totalScore: 1850,
          totalStudyMinutes: 2310,
          percentile: 8,
          rank: 3,
          currentStreak: 14,
          modulePerformance: [
            { moduleId: 1, moduleTitle: "M1: Web Evolution", averageScore: 92 },
            { moduleId: 2, moduleTitle: "M2: Blockchain Architecture", averageScore: 86 },
            { moduleId: 3, moduleTitle: "M3: Cryptography & Hashing", averageScore: 88 },
            { moduleId: 4, moduleTitle: "M4: Digital Signatures", averageScore: 85 },
          ],
          activityDates,
        });

        setCertEligibility({
          completedSubmodules: 18,
          totalSubmodules: 123,
          isCertificateEligible: false,
          remainingSubmodules: 105,
        });

        setLeaderboardRank(3);
        setPaymentProfile({
          isPaymentVerified: false,
          hasTransactionId: false,
        });
        setAllocationStatus(null);
        setLoadingCert(false);
        return;
      }

      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const res = await fetch(`${baseURL}/api/me/discount`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.discountPercentage === "number") {
            setUserDiscount(data.discountPercentage);
          }
        }
      } catch (error) {
        console.error("Failed to fetch dynamic discount:", error);
      }

      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const res = await fetch(`${baseURL}/api/dashboard/${user.id}`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setApiData(data);
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      }

      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const res = await fetch(`${baseURL}/api/dashboard/certificate-eligibility`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setCertEligibility(data);
        }
      } catch (error) {
        console.error("Failed to fetch certificate eligibility:", error);
      }
      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const token = typeof window !== "undefined" ? localStorage.getItem("admin-token") : null;
        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(`${baseURL}/api/me`, {
          credentials: "include",
          headers,
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.user?.certificateImage) {
            setClaimedCertificate(data.user.certificateImage);
          }
          if (data?.user?.certificateTxHash) {
            setClaimedCertificateTxHash(data.user.certificateTxHash);
          }
          if (data?.user) {
            setPaymentProfile({
              isPaymentVerified: !!(data.user.isPaymentVerified || data.user.paymentVerified),
              hasTransactionId: !!(data.user.transactionId && data.user.transactionId.trim()),
            });
            if (data.user.role) {
              setLiveRole(data.user.role);
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch user profile for certificate:", error);
      } finally {
        setLoadingCert(false);
      }

      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const res = await fetch(`${baseURL}/api/node-purchase/me?id=${user.id}`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          let list: any[] = [];
          if (Array.isArray(data)) list = data;
          else if (Array.isArray(data?.data)) list = data.data;
          else if (Array.isArray(data?.purchases)) list = data.purchases;
          else if (data?.purchase) list = [data.purchase];
          else if (data?.data) list = [data.data];
          else if (data?.status) list = [data];

          if (list.length > 0) {
            const latest = [...list].sort((a, b) => {
              const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
              const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
              return tb - ta;
            })[0];
            setAllocationStatus({
              id: latest._id || latest.id,
              status: latest.status,
              rejectionNote: latest.rejectionNote,
              accountHolderName: latest.accountHolderName,
              category: latest.category,
              amountPaid: latest.amountPaid,
              paymentDate: latest.paymentDate,
              transactionId: latest.transactionId,
              paymentMethod: latest.paymentMethod,
              additionalNotes: latest.additionalNotes,
              paymentScreenshotUrl: latest.paymentScreenshotUrl,
              address: latest.address,
            });
          } else {
            setAllocationStatus(null);
          }
        }
      } catch (error) {
        console.error("Failed to fetch course allocation status:", error);
      }

      try {
        const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
        const token = typeof window !== "undefined" ? localStorage.getItem("admin-token") : null;
        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(`${baseURL}/api/leaderboard`, {
          method: "GET",
          credentials: "include",
          headers
        });
        if (res.ok) {
          const raw = await res.json();
          const valid = raw.filter((e: any) => e._id != null && e.name != null);
          const mapped = valid.map((e: any) => {
            const isCurrentUser = e._id === user.id || e._id === (user as any)._id || (e.email && e.email === user.email);
            const scoreVal = e.progressPercentage ?? e.score ?? 0;
            const totalMods = e.totalModules ?? 21;
            const modulesDoneVal = e.modulesDone ?? Math.round((scoreVal / 100) * totalMods);
            return {
              id: e._id ?? "",
              name: e.name ?? "Unknown",
              score: scoreVal,
              modulesDone: modulesDoneVal,
              totalModules: totalMods,
              streak: e.currentStreak ?? e.streak ?? 0,
              coins: e.coins ?? 0,
              rank: e.rank,
              isYou: !!isCurrentUser,
            };
          });

          mapped.sort((a: any, b: any) => {
            if (b.score !== a.score) return b.score - a.score;
            if (b.modulesDone !== a.modulesDone) return b.modulesDone - a.modulesDone;
            return (a.rank ?? 999) - (b.rank ?? 999);
          });

          const userIdx = mapped.findIndex((e: any) => e.isYou);
          if (userIdx !== -1) {
            setLeaderboardRank(userIdx + 1);
          }
        }
      } catch (error) {
        console.error("Failed to fetch leaderboard for rank:", error);
      }
    };
    fetchDashboardData();
  }, [user?.id]);

  const analytics = useMemo(() => {
    if (!mounted) return null;
    const local = computeStudentAnalytics(curriculum);
    if (apiData) {
      if (apiData.courseProgress) {
        local.overallProgress = Math.round(apiData.courseProgress.progressPercentage || 0);
        local.modulesCompleted = apiData.courseProgress.completedModules || 0;
        local.totalModules = apiData.courseProgress.totalModules || local.totalModules;

        const completed = local.modulesCompleted;
        const unlockedIds = apiData.courseProgress.unlockedModuleIds || [];
        const inProgress = Math.max(0, unlockedIds.length - completed);
        const locked = Math.max(0, local.totalModules - completed - inProgress);

        local.completionDonut = [
          { name: "Completed", value: completed, color: "#22c55e" },
          { name: "In Progress", value: inProgress, color: "#f97316" },
          { name: "Locked", value: locked, color: "#64748b" },
        ];

        // Recalculate phase progress percentages and statuses based on modulesCompleted
        let remainingCompleted = local.modulesCompleted;
        const completedModuleIds = apiData.courseProgress.completedModuleIds || [];
        const updatedPhaseJourney: typeof local.phaseJourney = [];

        curriculum.phases.forEach((ph, idx) => {
          const phaseModules = curriculum.modules.filter((m) => m.phaseId === ph.id);
          const totalInPhase = phaseModules.length;

          let completedInPhase = 0;
          if (completedModuleIds.length > 0) {
            completedInPhase = phaseModules.filter(m => completedModuleIds.includes(m.id)).length;
          } else {
            completedInPhase = Math.min(remainingCompleted, totalInPhase);
            remainingCompleted = Math.max(0, remainingCompleted - completedInPhase);
          }

          const percent = totalInPhase > 0 ? Math.round((completedInPhase / totalInPhase) * 100) : 0;

          let status: "completed" | "active" | "locked" = "locked";
          if (percent >= 100) {
            status = "completed";
          } else if (ph.id === local.currentPhaseId || (idx > 0 && updatedPhaseJourney[idx - 1]?.status === "completed") || (idx > 0 && completedInPhase > 0)) {
            status = "active";
          } else if (idx === 0) {
            status = "active";
          }

          updatedPhaseJourney.push({
            phaseId: ph.id,
            title: ph.title,
            percent,
            status,
          });
        });

        local.phaseJourney = updatedPhaseJourney;
      }
      if (apiData.averageScore !== undefined && apiData.averageScore !== null) {
        local.averageScore = apiData.averageScore;
      }
      if (apiData.totalStudyMinutes !== undefined && apiData.totalStudyMinutes !== null) {
        local.totalStudyHours = Math.round((apiData.totalStudyMinutes / 60) * 10) / 10;
      }
      if (apiData.percentile !== undefined && apiData.percentile !== null) {
        local.percentile = apiData.percentile;
      }
      if (apiData.rank !== undefined && apiData.rank !== null) {
        local.rank = apiData.rank;
      }
      if (apiData.currentStreak !== undefined && apiData.currentStreak !== null) {
        local.streakDays = apiData.currentStreak;
      }
      if (apiData.modulePerformance && Array.isArray(apiData.modulePerformance)) {
        local.moduleScores = apiData.modulePerformance.map((item: any) => ({
          name: item.moduleTitle || `M${item.moduleId}`,
          score: item.averageScore || item.totalScore || 0,
          moduleId: item.moduleId,
        }));
      }

      if (apiData.activityDates && Array.isArray(apiData.activityDates)) {
        const activeDatesMap = new Map<string, number>();
        apiData.activityDates.forEach((d: any) => {
          let dateStr = "";
          let count = 1;
          if (typeof d === "string") {
            dateStr = d.slice(0, 10);
          } else if (d && typeof d.date === "string") {
            dateStr = d.date.slice(0, 10);
            if (typeof d.activityCount === "number") {
              count = d.activityCount;
            }
          } else if (d && typeof d.toISOString === "function") {
            dateStr = d.toISOString().slice(0, 10);
          } else if (d && typeof d.slice === "function") {
            dateStr = d.slice(0, 10);
          }
          if (dateStr) {
            activeDatesMap.set(dateStr, count);
          }
        });

        local.activityHeatmap = local.activityHeatmap.map((item) => ({
          date: item.date,
          count: activeDatesMap.has(item.date) ? activeDatesMap.get(item.date) || 0 : 0,
        }));

        const totalActivityCount = apiData.activityDates.reduce((sum: number, d: any) => {
          let count = 0;
          if (typeof d === "string") count = 1;
          else if (d && typeof d.date === "string") count = d.activityCount || 1;
          else if (d) count = 1;
          return sum + count;
        }, 0) || 1;
        const totalStudyMinutes = apiData.totalStudyMinutes || 0;

        local.dailyStudy = Array.from({ length: 7 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          const key = d.toISOString().slice(0, 10);
          const dayName = d.toLocaleString('en-US', { weekday: 'short' });
          const dayDate = d.getDate();

          let logins = activeDatesMap.has(key) ? 1 : 0;

          let minutes = 0;
          if (activeDatesMap.has(key)) {
            const count = activeDatesMap.get(key) || 1;
            // Estimate daily study time based on activity count rather than 
            // flawed redistribution of lifetime totalStudyMinutes.
            minutes = count * 15;
          }

          return {
            day: `${dayName} ${dayDate}`,
            minutes,
            logins,
          };
        });
      }
    }
    return local;
  }, [mounted, curriculum, apiData, selectedDate]);

  if (!ready || !user || !analytics) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--border)] border-t-mst-red" />
      </div>
    );
  }

  const firstName = user.fullName.split(" ")[0];
  const referralCode = `MST-${user.id.slice(-6).toUpperCase()}`;
  const referralLink = referralCode ? `${typeof window !== "undefined" ? window.location.origin : ""}/register?ref=${referralCode}` : "";

  const isAnotherUser = user.fullName.toLowerCase().includes("another") || user.email.toLowerCase().includes("another");

  const referralRecords: { name: string; joinedAt: string; status: string; eligible: boolean }[] = isAnotherUser ? [
  ] : [
  ];

  const successfulReferrals = referralRecords.filter((record) => record.eligible).length;
  const withdrawUnlocked = successfulReferrals > 0;
  const xpPct = Math.round(
    ((analytics.xp % 120) / Math.max(analytics.xpToNext, 1)) * 100
  );
  const currentPhaseIndex = Math.max(1, analytics.phaseJourney.findIndex(p => p.phaseId === analytics.currentPhaseId) + 1);

  const today = new Date();
  const currentMonthDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const currentMonth = currentMonthDate.getMonth();
  const currentYear = currentMonthDate.getFullYear();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthName = currentMonthDate.toLocaleString('default', { month: 'short', year: 'numeric' });

  const monthData = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(Date.UTC(currentYear, currentMonth, i + 1));
    const key = d.toISOString().slice(0, 10);
    const existing = analytics.activityHeatmap.find(h => h.date === key);
    return { date: key, count: existing ? existing.count : 0 };
  });

  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  return (
    <>


      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsSidebarOpen(false)}
          />

          <aside className="relative flex w-64 max-w-xs flex-1 flex-col border-r border-[var(--border)] bg-[var(--surface)] p-5 animate-in slide-in-from-left duration-200">
            <div className="absolute right-4 top-4">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--border)]/50 hover:text-[var(--text)] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 border-b border-[var(--border)] pb-5 pt-2">
              {user.profileImageUrl || user.profileImage || user.profilePhoto ? (
                <img src={user.profileImageUrl || user.profileImage || user.profilePhoto} alt={user.fullName} className="h-10 w-10 rounded-full object-cover shrink-0" />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-mst-red text-sm font-bold text-white shrink-0">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text)]">
                  {user.fullName}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">
                  Phase {currentPhaseIndex}
                </p>
              </div>
            </div>

            <nav className="flex-1 space-y-1 py-4 overflow-y-auto">
              {[
                { id: "overview", href: basePath, icon: LayoutDashboard, label: "Overview" },
                { href: "/learn", icon: TreePine, label: "Learning Tree" },
                ...(!isAdmin ? [{ id: "progress", href: `${basePath}#progress`, icon: BarChart3, label: "Progress" }] : []),
                ...(!isAdmin ? [{ id: "submissions", href: `${basePath}#submissions`, icon: BookOpen, label: "Submission Progress" }] : []),
                ...(!isAdmin ? [{ id: "refer", href: `${basePath}#refer`, icon: Gift, label: "Refer & Earn" }] : []),
                ...(isAdmin ? [
                  { href: "/admin/submissions", icon: BookOpen, label: "Submission Review" },
                  { href: "/admin/users", icon: Users, label: "User Management" },
                  { href: "/admin/referrals", icon: BarChart3, label: "Referral Analytics" },
                ] : []),
                { id: "profile", href: `${basePath}#profile`, icon: User, label: "Profile" },
              ].map((item) => {
                const isActive = item.id ? activeTab === item.id : false;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setIsSidebarOpen(false);
                      if (item.id) {
                        setActiveTab(item.id);
                      }
                    }}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive
                      ? "bg-mst-red/10 text-mst-red"
                      : "text-[var(--text-muted)] hover:bg-[var(--border)]/40 hover:text-[var(--text)]"
                      }`}
                  >
                    <item.icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto border-t border-[var(--border)] pt-4 space-y-1">
              {!isAdmin && paymentProfile && !paymentProfile.isPaymentVerified && (
                <div className="mb-3 rounded-lg border p-3 text-xs font-semibold" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                  <div className="flex items-center gap-1.5" style={{ color: '#e31e24' }}>
                    <AlertCircle size={14} className="shrink-0" />
                    <span className="font-bold">
                      {allocationStatus?.status === "REJECTED"
                        ? "Payment Rejected"
                        : allocationStatus?.status === "PENDING"
                          ? "Payment Verification Pending"
                          : "Payment Pending"}
                    </span>
                  </div>
                  <p className="mt-1 leading-snug" style={{ color: '#e31e24' }}>
                    {allocationStatus?.status === "REJECTED"
                      ? allocationStatus.rejectionNote
                        ? `Reason: ${allocationStatus.rejectionNote}. Please resubmit with correct details.`
                        : "Your payment could not be verified. Please resubmit with correct details."
                      : allocationStatus?.status === "PENDING"
                        ? "We're verifying your payment in between working hours. Your curriculum will unlock once it's approved. Please ignore if already paid."
                        : "Complete your payment to unlock the full curriculum."}
                  </p>
                  {allocationStatus?.status !== "PENDING" && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSidebarOpen(false);
                        openPaymentModal();
                      }}
                      className="mt-2 w-full rounded-lg bg-mst-red px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 cursor-pointer"
                    >
                      {allocationStatus?.status === "REJECTED" ? "Resubmit Payment" : "Pay Now"}
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={async () => {
                  try {
                    let baseURL = process.env.NEXT_PUBLIC_BASE_URL;
                    await fetch(`${baseURL}/api/auth/logout`, {
                      method: "POST",
                      credentials: "include",
                      headers: {
                        "Content-Type": "application/json",
                      },
                    });
                  } catch (e) {
                    console.error(e);
                  }
                  logout();
                  window.location.href = '/login';
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] transition hover:bg-[var(--border)]/40 hover:text-[var(--text)]"
              >
                <LogOut size={16} />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex h-[calc(100vh-4rem)] bg-[var(--bg)] overflow-hidden">
        <aside className="hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] lg:fixed lg:top-16 lg:left-0 lg:flex z-20">
          <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-5">
            {user.profileImageUrl || user.profileImage || user.profilePhoto ? (
              <img src={user.profileImageUrl || user.profileImage || user.profilePhoto} alt={user.fullName} className="h-10 w-10 rounded-full object-cover shrink-0" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-mst-red text-sm font-bold text-white shrink-0">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text)]">
                {user.fullName}
              </p>
              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Phase {currentPhaseIndex}
              </p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {[
              { id: "overview", href: basePath, icon: LayoutDashboard, label: "Overview" },
              { href: "/learn", icon: TreePine, label: "Learning Tree" },
              ...(!isAdmin ? [{ id: "progress", href: `${basePath}#progress`, icon: BarChart3, label: "Progress" }] : []),
              ...(!isAdmin ? [{ id: "submissions", href: `${basePath}#submissions`, icon: BookOpen, label: "Submission Progress" }] : []),
              ...(!isAdmin ? [{ id: "refer", href: `${basePath}#refer`, icon: Gift, label: "Refer & Earn" }] : []),
              ...(isAdmin ? [
                { href: "/admin/submissions", icon: BookOpen, label: "Submission Review" },
                { href: "/admin/users", icon: Users, label: "User Management" },
                { href: "/admin/referrals", icon: BarChart3, label: "Referral Analytics" },
              ] : []),
              { id: "profile", href: `${basePath}#profile`, icon: User, label: "Profile" },
            ].map((item) => {
              const isActive = item.id ? activeTab === item.id : false;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (item.id) {
                      setActiveTab(item.id);
                    }
                  }}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive
                    ? "bg-mst-red/10 text-mst-red"
                    : "text-[var(--text-muted)] hover:bg-[var(--border)]/40 hover:text-[var(--text)]"
                    }`}
                >
                  <item.icon size={16} />
                  {item.label}
                </Link>
              );
            })}

            {isAdmin && (
              <div className="mt-4 space-y-1 border-t border-[var(--border)] pt-4">
                <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                  Admin Dashboards
                </p>
                {[
                  { role: "student", href: "/dashboard/student", label: "Student" },
                  { role: "validator", href: "/dashboard/validator", label: "Validator" },
                  { role: "working-professional", href: "/dashboard/working-professional", label: "Web3 Enthusiast" },
                  { role: "non-validator", href: "/dashboard/non-validator", label: "General User" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition text-[var(--text-muted)] hover:bg-[var(--border)]/40 hover:text-[var(--text)]`}
                  >
                    <BookOpen size={16} />
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </nav>
          <div className="mt-auto border-t border-[var(--border)] px-3 py-4 space-y-1">
            {!isAdmin && paymentProfile && !paymentProfile.isPaymentVerified && (
              <div className="mb-3 rounded-lg border p-3 text-xs font-semibold" style={{ backgroundColor: '#fff5f5', borderColor: '#f5c6cb' }}>
                <div className="flex items-center gap-1.5" style={{ color: '#e31e24' }}>
                  <AlertCircle size={14} className="shrink-0" />
                  <span className="font-bold">
                    {allocationStatus?.status === "REJECTED"
                      ? "Payment Rejected"
                      : allocationStatus?.status === "PENDING"
                        ? "Payment Verification Pending"
                        : "Payment Pending"}
                  </span>
                </div>
                <p className="mt-1 leading-snug" style={{ color: '#e31e24' }}>
                  {allocationStatus?.status === "REJECTED"
                    ? allocationStatus.rejectionNote
                      ? `Reason: ${allocationStatus.rejectionNote}. Please resubmit with correct details.`
                      : "Your payment could not be verified. Please resubmit with correct details."
                    : allocationStatus?.status === "PENDING"
                      ? "We're verifying your payment in between working hours. Your curriculum will unlock once it's approved. Please ignore if already paid."
                      : "Complete your payment to unlock the full curriculum."}
                </p>
                {allocationStatus?.status !== "PENDING" && (
                  <button
                    type="button"
                    onClick={openPaymentModal}
                    className="mt-2 w-full rounded-lg bg-mst-red px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 cursor-pointer"
                  >
                    {allocationStatus?.status === "REJECTED" ? "Resubmit Payment" : "Pay Now"}
                  </button>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={async () => {
                try {
                  let baseURL = process.env.NEXT_PUBLIC_BASE_URL;
                  await fetch(`${baseURL}/api/auth/logout`, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                      "Content-Type": "application/json",
                    },
                  });
                } catch (e) {
                  console.error(e);
                }
                logout();
                window.location.href = '/login';
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] transition hover:bg-[var(--border)]/40 hover:text-[var(--text)]"
            >
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </aside>

        <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden lg:ml-64">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" aria-hidden />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 50% 40% at 20% 10%, rgba(168,85,247,0.12), transparent 55%), radial-gradient(ellipse 45% 35% at 80% 80%, rgba(59,130,246,0.1), transparent 50%)",
            }}
            aria-hidden
          />

          <main className="relative z-10 flex-1 overflow-y-auto px-4 py-6 pb-24 sm:px-6 lg:py-8 lg:pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <div className="mx-auto max-w-6xl">
              <div className="mb-4 flex items-center justify-between lg:hidden border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(true)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--border)]/50 hover:text-[var(--text)] transition cursor-pointer"
                  >
                    <Menu size={20} />
                  </button>
                  <p className="text-sm font-bold text-[var(--text)]">
                    Command Center
                  </p>
                </div>
              </div>

              {activeTab === 'profile' ? (
                <StudentProfile user={user} />
              ) : activeTab === 'refer' ? (
                <ReferAndEarnTab
                  referralCode={referralCode}
                  referralLink={referralLink}
                  referralRecords={referralRecords}
                  successfulReferrals={successfulReferrals}
                  withdrawUnlocked={withdrawUnlocked}
                />
              ) : activeTab === 'submissions' ? (
                <SubmissionProgressTab user={user} curriculum={curriculum} />
              ) : activeTab === 'progress' ? (
                <PlaceholderTab
                  title="Learning Progress"
                  icon={BarChart3}
                  description="Track your course completion, activity heatmap, and performance analytics here as you learn."
                />
              ) : (
                <>
                  <motion.section
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="group relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-[var(--surface)] to-[var(--surface)]/40 p-6 backdrop-blur-3xl sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.06)] transition-all duration-500 hover:shadow-[0_20px_80px_rgba(168,85,247,0.15)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.2)]"
                  >
                    <div className="absolute -right-20 -top-20 h-[500px] w-[500px] rounded-full bg-purple-500/20 blur-[120px] transition-all duration-1000 group-hover:bg-purple-500/30 group-hover:scale-110" />
                    <div className="absolute -bottom-24 -left-24 h-[400px] w-[400px] rounded-full bg-mst-red/20 blur-[100px] transition-all duration-1000 group-hover:bg-mst-red/30 group-hover:scale-110" />
                    <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.25em] text-mst-red">
                          Personal learning command center
                        </p>
                        <h1 className="mt-3 text-3xl font-black tracking-tight text-[var(--text)] sm:text-4xl">
                          Welcome back, {firstName} <span className="inline-block origin-[70%_70%] hover:animate-pulse cursor-default">👋</span>
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                          You are ahead of{" "}
                          <strong className="text-[var(--text)]">{100 - analytics.percentile}%</strong> of
                          learners this week. Keep pushing - your next milestone is close.
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                          <span className="flex items-center rounded-full border border-orange-500/40 bg-orange-500/10 px-3.5 py-1.5 text-xs font-bold text-orange-500 shadow-sm backdrop-blur-sm transition hover:bg-orange-500/20">
                            <Flame className="mr-1.5 h-4 w-4" />
                            {analytics.streakDays}d streak
                          </span>
                          <span className="flex items-center rounded-full border border-purple-500/40 bg-purple-500/10 px-3.5 py-1.5 text-xs font-bold text-purple-400 shadow-sm backdrop-blur-sm transition hover:bg-purple-500/20">
                            Phase {currentPhaseIndex}: {currentPhaseIndex === 1 ? "Foundation" : currentPhaseIndex === 2 ? "Tooling" : currentPhaseIndex === 3 ? "Build" : "Launch"}
                          </span>
                          <span className="flex items-center rounded-full border border-blue-500/40 bg-blue-500/10 px-3.5 py-1.5 text-xs font-bold text-blue-400 shadow-sm backdrop-blur-sm transition hover:bg-blue-500/20">
                            Rank #{leaderboardRank ?? analytics.rank}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-5">
                        <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="6" />
                            <circle
                              cx="50"
                              cy="50"
                              r="42"
                              fill="none"
                              stroke="url(#lvlGrad)"
                              strokeWidth="6"
                              strokeLinecap="round"
                              strokeDasharray={`${analytics.overallProgress * 2.64} 264`}
                            />
                            <defs>
                              <linearGradient id="lvlGrad" x1="0" y1="0" x2="100" y2="100">
                                <stop offset="0%" stopColor="#e31e24" />
                                <stop offset="100%" stopColor="#a855f7" />
                              </linearGradient>
                            </defs>
                          </svg>
                          <div className="text-center">
                            <p className="text-2xl font-black text-[var(--text)]">P{currentPhaseIndex}</p>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                              Phase
                            </p>
                          </div>
                        </div>
                        <div className="min-w-[150px]">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">XP Progress</p>
                          <p className="mt-1 text-2xl font-black tracking-tight text-[var(--text)]">
                            {analytics.overallProgress}% <span className="text-sm font-bold text-[var(--text-muted)]">Complete</span>
                          </p>
                          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--border)]/50 shadow-inner">
                            <motion.div
                              className="relative h-full rounded-full bg-gradient-to-r from-mst-red via-purple-500 to-blue-500"
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, analytics.overallProgress)}%` }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                            />
                          </div>
                          <p className="mt-2 flex justify-between text-[11px] font-medium text-[var(--text-muted)]">
                            <span>{100 - analytics.overallProgress}% to go</span>
                            {analytics.overallProgress < 100 && (
                              <span className="font-bold text-[var(--text)]">Keep learning</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.section>

                  {certEligibility && (
                    <motion.section
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-6"
                    >
                      <GlassCard className="relative overflow-hidden border-mst-red/20 bg-gradient-to-br from-[var(--surface)] to-[var(--surface)]/40 p-6 backdrop-blur-3xl shadow-[0_20px_50px_rgba(227,30,36,0.05)]">
                        <div className="absolute -right-16 -top-16 h-36 w-36 rounded-full bg-mst-red/10 blur-2xl pointer-events-none" />
                        <div className="absolute -left-16 -bottom-16 h-36 w-36 rounded-full bg-purple-500/10 blur-2xl pointer-events-none" />

                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                          <div className="flex-1">
                            <div className="flex items-center gap-2.5">
                              <div className="rounded-xl bg-mst-red/15 p-2 text-mst-red animate-pulse">
                                <Award className="h-5 w-5" />
                              </div>
                              <div>
                                <h3 className="text-base font-black tracking-tight text-[var(--text)]">Academy Course Certificate</h3>
                                <p className="text-xs text-[var(--text-muted)]">Complete all submodules of your curriculum to unlock your official certification.</p>
                              </div>
                            </div>

                            <div className="mt-5">
                              <div className="flex justify-between text-xs font-bold text-[var(--text-muted)] mb-2">
                                <span>Submodule Completion Progress</span>
                                <span className="text-[var(--text)]">
                                  {certEligibility.completedSubmodules} / {certEligibility.totalSubmodules} ({Math.round((certEligibility.completedSubmodules / Math.max(1, certEligibility.totalSubmodules)) * 100)}%)
                                </span>
                              </div>
                              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--border)]/50 shadow-inner">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-mst-red via-purple-500 to-emerald-500 transition-all duration-1000"
                                  style={{ width: `${Math.min(100, (certEligibility.completedSubmodules / Math.max(1, certEligibility.totalSubmodules)) * 100)}%` }}
                                />
                              </div>
                              <p className="mt-2 text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                                {certEligibility.isCertificateEligible ? (
                                  <span className="text-emerald-500 font-bold flex items-center gap-1">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> All requirements met! You can now claim your certificate.
                                  </span>
                                ) : (
                                  <span className="flex items-center gap-1">
                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-mst-red" />
                                    {certEligibility.remainingSubmodules} submodules remaining to unlock.
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-start md:justify-end">
                            {claimedCertificate && certEligibility?.isCertificateEligible ? (
                              <div className="flex flex-col items-center md:items-end gap-2">
                                <button
                                  onClick={() => setIsClaimModalOpen(true)}
                                  className="group relative flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:brightness-110 hover:-translate-y-0.5 cursor-pointer px-6 py-3.5 text-sm font-extrabold transition-all duration-300"
                                >
                                  View Certificate
                                </button>
                                {claimedCertificateTxHash && (
                                  <a
                                    href={`https://mstscan.com/tx/${claimedCertificateTxHash}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-emerald-500 hover:text-emerald-600 font-extrabold tracking-wide uppercase flex items-center gap-1 transition-colors"
                                  >
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    On-Chain Verified
                                  </a>
                                )}
                              </div>
                            ) : (
                              <button
                                disabled={!certEligibility?.isCertificateEligible}
                                onClick={handleClaimCertificate}
                                className={`group relative flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition-all duration-300 ${certEligibility?.isCertificateEligible
                                  ? "bg-gradient-to-r from-mst-red to-purple-600 text-white shadow-lg shadow-mst-red/25 hover:brightness-110 hover:-translate-y-0.5 cursor-pointer hover:shadow-purple-500/25"
                                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] cursor-not-allowed opacity-60"
                                  }`}
                              >
                                {!certEligibility?.isCertificateEligible && <Lock className="h-4 w-4 text-[var(--text-muted)]" />}
                                Claim Certificate
                              </button>
                            )}
                          </div>
                        </div>
                      </GlassCard>
                    </motion.section>
                  )}

                  <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    {[
                      { label: "Completion", value: `${analytics.overallProgress}%`, icon: Target, color: "text-mst-red", bg: "bg-mst-red/10 border-mst-red/20" },
                      { label: "Modules", value: `${analytics.modulesCompleted}/${analytics.totalModules}`, icon: BookOpen, color: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20" },
                      { label: "Avg Score", value: analytics.averageScore > 0 ? `${analytics.averageScore}%` : "-", icon: Award, color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
                      { label: "Total Score", value: apiData?.totalScore !== undefined && apiData?.totalScore !== null ? `${apiData.totalScore}/2100` : "-", icon: Brain, color: "text-purple-500", bg: "bg-purple-500/10 border-purple-500/20" },
                      { label: "Study Time", value: `${analytics.totalStudyHours}h`, icon: Clock, color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20" },
                      // { label: "Focus", value: `${analytics.focusScore}%`, icon: Zap, color: "text-orange-500", bg: "bg-orange-500/10 border-orange-500/20" },
                      //{ label: "Consistency", value: `${analytics.revisionConsistency}%`, icon: TrendingUp, color: "text-purple-400", bg: "bg-purple-400/10 border-purple-400/20" },
                      { label: "Percentile", value: `Top ${analytics.percentile}%`, icon: Trophy, color: "text-mst-red", bg: "bg-mst-red/10 border-mst-red/20" },
                    ].map((s, i) => (
                      <GlassCard key={s.label} className="!p-5 group cursor-default">
                        <div className="flex flex-col gap-2.5">
                          <div className={`w-fit rounded-xl border ${s.bg} p-2.5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                            <s.icon className={`h-5 w-5 ${s.color}`} />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                              {s.label}
                            </p>
                            <p className="mt-0.5 text-2xl font-black text-[var(--text)] tracking-tight">{s.value}</p>
                          </div>
                        </div>
                      </GlassCard>
                    ))}
                  </section>

                  {/* Phase journey */}
                  <section id="refer-earn" className="mt-8 scroll-mt-24">
                    <h2 className="mb-4 text-lg font-black text-[var(--text)]">Learning Journey</h2>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {analytics.phaseJourney.map((ph, i) => (
                        <Link
                          key={ph.phaseId}
                          href="/learn"
                          className={`group relative overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${ph.status === "active"
                            ? "border-orange-500/50 bg-gradient-to-br from-orange-500/10 to-transparent shadow-lg shadow-orange-500/10"
                            : ph.status === "completed"
                              ? "border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-transparent"
                              : "border-[var(--border)] bg-[var(--surface)]/60 opacity-70 hover:opacity-100"
                            }`}
                        >
                          {ph.status === "active" && (
                            <span className="absolute right-4 top-4 h-2.5 w-2.5 animate-pulse rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
                          )}
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Phase {i + 1}
                          </p>
                          <p className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-[var(--text)]">{ph.title}</p>
                          <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--border)] shadow-inner">
                            <div
                              className={`h-full rounded-full transition-all duration-1000 ${ph.status === "completed"
                                ? "bg-emerald-500"
                                : "bg-gradient-to-r from-mst-red to-orange-500"
                                }`}
                              style={{ width: `${ph.percent}%` }}
                            />
                          </div>
                          <p className="mt-2 text-xs font-bold text-[var(--text-muted)]">{ph.percent}%</p>
                        </Link>
                      ))}
                    </div>
                  </section>

                  {/* Charts row 1 */}
                  {/* <section className="mt-8 grid gap-4 lg:grid-cols-2">
                  <GlassCard>
                    <h3 className="text-sm font-black text-[var(--text)]">Your Learning Growth</h3>
                    <div className="mt-4 h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={analytics.growthData}>
                          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="week" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12 }} />
                          <Line type="monotone" dataKey="progress" stroke="#e31e24" strokeWidth={2.5} dot={{ r: 4 }} />
                          <Line type="monotone" dataKey="score" stroke="#a855f7" strokeWidth={2} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </GlassCard>

                  <GlassCard>
                    <h3 className="text-sm font-black text-[var(--text)]">Skill Strength Analysis</h3>
                    <div className="mt-2 h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={analytics.skillRadar}>
                          <PolarGrid stroke="var(--border)" />
                          <PolarAngleAxis dataKey="skill" tick={{ fill: "var(--text-muted)", fontSize: 9 }} />
                          <Radar dataKey="value" stroke="#a855f7" fill="#a855f7" fillOpacity={0.35} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </GlassCard>
                </section> */}

                  {/* Charts row 2 */}
                  <section className="mt-4 grid gap-4 lg:grid-cols-3">
                    <GlassCard className="lg:col-span-1">
                      <h3 className="text-sm font-black text-[var(--text)]">Course Completion</h3>
                      <div className="mt-2 h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={analytics.completionDonut}
                              dataKey="value"
                              innerRadius={45}
                              outerRadius={70}
                              paddingAngle={4}
                            >
                              {analytics.completionDonut.map((e) => (
                                <Cell key={e.name} fill={e.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                                borderRadius: '10px',
                                color: 'var(--text)',
                                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.24)',
                                padding: '8px 12px',
                              }}
                              itemStyle={{ color: 'var(--text)', fontWeight: 600 }}
                              labelStyle={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}
                              formatter={(value: any, name: any) => [`${value ?? 0} modules`, name]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex flex-wrap justify-center gap-3 text-[10px] font-bold">
                        {analytics.completionDonut.map((e) => (
                          <span key={e.name} className="flex items-center gap-1 text-[var(--text-muted)]">
                            <span className="h-2 w-2 rounded-full" style={{ background: e.color }} />
                            {e.name}
                          </span>
                        ))}
                      </div>
                    </GlassCard>

                    <GlassCard className="lg:col-span-2">
                      <h3 className="text-sm font-black text-[var(--text)]">Module Performance</h3>
                      <div className="mt-4 h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={analytics.moduleScores.length ? analytics.moduleScores : [{ name: "-", score: 0, moduleId: 0 }]}
                            margin={{ top: 5, right: 5, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                            <YAxis domain={[0, 100]} width={25} tick={{ fill: "var(--text-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                            <Tooltip
                              cursor={{ fill: 'var(--border)', opacity: 0.25 }}
                              contentStyle={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                                borderRadius: '10px',
                                color: 'var(--text)',
                                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.24)',
                                padding: '8px 12px',
                              }}
                              itemStyle={{ color: 'var(--text)', fontWeight: 600 }}
                              labelStyle={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}
                              formatter={(value: any) => [`${value ?? 0} / 100`, 'Score']}
                            />
                            <Bar dataKey="score" radius={[4, 4, 0, 0]} fill="#e31e24" maxBarSize={28} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </GlassCard>
                  </section>

                  {/* Heatmap + study time */}
                  <section className="mt-4 grid gap-4 lg:grid-cols-2">
                    <GlassCard>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-[var(--text)]">Daily Consistency</h3>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setMonthOffset(prev => prev - 1)} className="p-1 rounded-md hover:bg-[var(--bg-muted)] transition-colors">
                            <ChevronLeft className="h-4 w-4 text-[var(--text-muted)]" />
                          </button>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] min-w-[70px] text-center">
                            {monthName}
                          </span>
                          <button onClick={() => setMonthOffset(prev => prev + 1)} className="p-1 rounded-md hover:bg-[var(--bg-muted)] transition-colors" disabled={monthOffset >= 0}>
                            <ChevronRight className={`h-4 w-4 ${monthOffset >= 0 ? 'text-[var(--border)]' : 'text-[var(--text-muted)]'}`} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-5 max-w-[280px] sm:max-w-[380px] mx-auto">
                        <div className="grid grid-cols-7 gap-2 sm:gap-2.5 text-center text-[10px] font-bold text-[var(--text-muted)] mb-3">
                          <span>Sun</span>
                          <span>Mon</span>
                          <span>Tue</span>
                          <span>Wed</span>
                          <span>Thu</span>
                          <span>Fri</span>
                          <span>Sat</span>
                        </div>
                        <div className="grid grid-cols-7 gap-2 sm:gap-2.5">
                          {Array.from({ length: firstDayIndex }).map((_, idx) => (
                            <div key={`empty-${idx}`} className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
                          ))}
                          {monthData.map((d) => (
                            <button
                              key={d.date}
                              title={`${d.date}: ${d.count} activities`}
                              onClick={() => setSelectedDate(d.date)}
                              className={`h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-md transition-transform hover:scale-110 focus:outline-none cursor-pointer ${selectedDate === d.date ? "ring-2 ring-[var(--text)] ring-offset-2 ring-offset-[var(--surface)] scale-105" : ""
                                }`}
                              style={{
                                background:
                                  d.count === 0
                                    ? "var(--border)"
                                    : "#e31e24",
                              }}
                            />
                          ))}
                        </div>
                      </div>
                      {selectedDate && (
                        <div className="mt-4 p-3 rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] text-xs text-[var(--text-muted)] flex justify-between items-center animate-in fade-in slide-in-from-top-1 duration-200">
                          <div>
                            <span className="font-bold text-[var(--text)]">Selected Date:</span> {selectedDate} &bull;{" "}
                            <span className="font-bold text-[var(--text)]">Activities:</span> {monthData.find(m => m.date === selectedDate)?.count || 0}
                          </div>
                          <button
                            onClick={() => setSelectedDate(null)}
                            className="text-[10px] uppercase font-bold text-mst-red hover:underline"
                          >
                            Clear Selection
                          </button>
                        </div>
                      )}
                    </GlassCard>

                    <GlassCard className="h-full">
                      <div className="flex h-full flex-col">
                        <h3 className="text-sm font-black text-[var(--text)]">Weekly Study Time</h3>
                        <div className="mt-4 flex-1 min-h-[11rem]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={analytics.dailyStudy}
                              margin={{ top: 8, right: 6, left: -4, bottom: 12 }}
                            >
                              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                              <XAxis 
                                dataKey="day" 
                                interval={0} 
                                tick={(props: any) => {
                                  const { x, y, payload } = props;
                                  const raw = String(payload?.value || "");
                                  const [dayName, dayNum] = raw.split(" ");
                                  return (
                                    <g transform={`translate(${x},${y})`}>
                                      <text
                                        x={0}
                                        y={0}
                                        dy={9}
                                        textAnchor="middle"
                                        fill="var(--text-muted)"
                                        fontSize={10}
                                        fontWeight={600}
                                      >
                                        {dayName}
                                      </text>
                                      {dayNum && (
                                        <text
                                          x={0}
                                          y={0}
                                          dy={20}
                                          textAnchor="middle"
                                          fill="var(--text-muted)"
                                          fontSize={9}
                                          opacity={0.8}
                                        >
                                          {dayNum}
                                        </text>
                                      )}
                                    </g>
                                  );
                                }}
                                axisLine={false} 
                                tickLine={false} 
                              />
                              <YAxis width={22} tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                              <Tooltip 
                                cursor={{ fill: 'var(--border)', opacity: 0.25 }}
                                contentStyle={{
                                  backgroundColor: 'var(--surface)',
                                  borderColor: 'var(--border)',
                                  borderRadius: '10px',
                                  color: 'var(--text)',
                                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.24)',
                                  padding: '8px 12px',
                                }}
                                itemStyle={{ color: 'var(--text)', fontWeight: 600 }}
                                labelStyle={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, marginBottom: '4px' }}
                                formatter={(value: any) => [`${value ?? 0} mins`, 'Study Time']}
                              />
                              <Bar dataKey="minutes" fill="#e31e24" radius={[4, 4, 0, 0]} maxBarSize={32} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </GlassCard>
                  </section>

                  {/* AI Insights */}
                  {/* <section className="mt-8">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-[var(--text)]">
                    <Brain className="h-5 w-5 text-purple-400" />
                    AI Improvement Insights
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {analytics.insights.map((text, i) => (
                      <GlassCard key={i} glow="rgba(168,85,247,0.12)">
                        <p className="text-sm leading-relaxed text-[var(--text-muted)]">{text}</p>
                      </GlassCard>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <GlassCard>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-500">Strengths</p>
                      <p className="mt-2 text-sm font-semibold text-[var(--text)]">
                        {analytics.strengths.length ? analytics.strengths.join(" · ") : "Complete assessments to discover strengths"}
                      </p>
                    </GlassCard>
                    <GlassCard>
                      <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Improve</p>
                      <p className="mt-2 text-sm font-semibold text-[var(--text)]">
                        {analytics.weaknesses.length ? analytics.weaknesses.join(" · ") : "Keep learning - weaknesses will appear here"}
                      </p>
                    </GlassCard>
                  </div>
                </section> */}

                  {/* Learning health */}
                  {/* <section className="mt-8">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-[var(--text)]">
                    <Shield className="h-5 w-5 text-blue-400" />
                    Learning Health
                  </h2>
                  <GlassCard>
                    <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                      <Gauge value={100 - analytics.health.burnoutRisk} label="Energy" color="#22c55e" />
                      <Gauge value={analytics.health.focusScore} label="Focus" color="#f97316" />
                      <Gauge value={analytics.health.retentionScore} label="Retention" color="#a855f7" />
                      <Gauge value={analytics.health.revisionHealth} label="Revision" color="#3b82f6" />
                      <Gauge value={analytics.health.learningSpeed} label="Speed" color="#eab308" />
                      <Gauge value={analytics.health.confidence} label="Confidence" color="#e31e24" />
                    </div>
                  </GlassCard>
                </section> */}

                  {/* Next actions */}
                  <section className="mt-8">
                    <h2 className="mb-4 text-lg font-black text-[var(--text)]">What To Do Next</h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {analytics.nextActions.map((action) => (
                        <Link
                          key={action.label}
                          href={action.href}
                          className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 px-5 py-4 transition-all duration-300 hover:-translate-y-1 hover:border-mst-red/40 hover:bg-mst-red/5 hover:shadow-[0_10px_30px_rgba(227,30,36,0.1)]"
                        >
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-mst-red/0 via-mst-red/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                          <div className="relative z-10 flex items-center gap-3">
                            {action.icon === "play" && <Play className="h-5 w-5 text-mst-red transition-transform duration-300 group-hover:scale-110" />}
                            {action.icon === "map" && <MapIcon className="h-5 w-5 text-purple-400 transition-transform duration-300 group-hover:scale-110" />}
                            {action.icon === "brain" && <Brain className="h-5 w-5 text-blue-400 transition-transform duration-300 group-hover:scale-110" />}
                            {action.icon === "trophy" && <Trophy className="h-5 w-5 text-amber-500 transition-transform duration-300 group-hover:scale-110" />}
                            <span className="text-sm font-bold text-[var(--text)] group-hover:text-mst-red transition-colors">{action.label}</span>
                          </div>
                          <ArrowRight className="relative z-10 h-4 w-4 text-[var(--text-muted)] transition-all duration-300 group-hover:translate-x-1 group-hover:text-mst-red" />
                        </Link>
                      ))}
                    </div>
                  </section>

                  {/* Achievements + ranking */}
                  <section className="mt-8 grid gap-4 lg:grid-cols-2">
                    <div>
                      <h2 className="mb-4 text-lg font-black text-[var(--text)]">Achievements</h2>
                      <div className="relative">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 opacity-40 select-none pointer-events-none">
                          {analytics.achievements.map((a) => (
                            <div
                              key={a.id}
                              className={`rounded-2xl border p-4 text-center transition ${a.unlocked
                                ? "border-amber-500/40 bg-amber-500/5 shadow-lg shadow-amber-500/10"
                                : "border-[var(--border)] bg-[var(--surface)]/50 opacity-50 grayscale"
                                }`}
                            >
                              <span className="text-2xl">{a.emoji}</span>
                              <p className="mt-2 text-xs font-black text-[var(--text)]">{a.title}</p>
                              <p className="mt-1 text-[10px] text-[var(--text-muted)]">{a.desc}</p>
                            </div>
                          ))}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="rounded-full bg-mst-red/10 border border-mst-red/35 px-6 py-2.5 text-sm sm:text-base font-black uppercase tracking-widest text-mst-red shadow-lg backdrop-blur-md">
                            Coming Soon
                          </span>
                        </div>
                      </div>
                    </div>

                    <GlassCard glow="rgba(227,30,36,0.1)">
                      <h3 className="text-sm font-black text-[var(--text)]">Community Ranking</h3>
                      <p className="mt-4 text-4xl font-black text-gradient-red">#{leaderboardRank ?? analytics.rank}</p>
                      <p className="mt-1 text-sm text-[var(--text-muted)]">
                        Top {analytics.percentile}% of academy learners
                      </p>
                      <div className="mt-4 space-y-2 text-sm">
                        <p className="flex justify-between">
                          <span className="text-[var(--text-muted)]">Modules completed</span>
                          <span className="font-bold">{analytics.modulesCompleted}/{analytics.totalModules}</span>
                        </p>
                        {/* <p className="flex justify-between">
                          <span className="text-[var(--text-muted)]">Coin balance</span>
                          <span className="font-bold text-amber-500">- $MSTC</span>
                        </p> */}
                        <p className="flex justify-between">
                          <span className="text-[var(--text-muted)]">Current module</span>
                          <span className="font-bold truncate max-w-[160px]">{analytics.activeModuleTitle}</span>
                        </p>
                      </div>
                      <Link
                        href="/leaderboard"
                        className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-mst-red hover:underline"
                      >
                        View full leaderboard
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </GlassCard>
                  </section>



                  <div className="mt-10 pb-8 text-center">
                    <Link
                      href="/learn"
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-mst-red to-purple-600 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-mst-red/25 transition hover:brightness-110"
                    >
                      <TreePine className="h-5 w-5" />
                      Continue on Learning Roadmap
                    </Link>
                  </div>
                </>
              )}
            </div>
          </main>
        </div>
      </div>

      {isClaimModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl border border-amber-500/35 bg-[var(--surface)] p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-center relative overflow-hidden">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-500/10 blur-3xl pointer-events-none animate-pulse" />
            <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-purple-500/10 blur-3xl pointer-events-none animate-pulse" />

            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-4 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-500 uppercase tracking-wider animate-bounce">
                <Trophy className="h-4 w-4 mr-1 text-amber-500" />
                Certified Graduate
              </div>

              <h3 className="text-3xl font-black text-[var(--text)] tracking-tight">Congratulations, {user.fullName}!</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)] max-w-lg leading-relaxed">
                You have successfully completed all submodules in the academy program. Your official graduation certificate has been claimed successfully and sent to your email!
              </p>

              {claimedCertificate && (
                <div className="mt-6 w-full transition-transform duration-300 hover:scale-[1.01] flex flex-col items-center">
                  <img
                    src={`${process.env.NEXT_PUBLIC_BASE_URL || ""}/${claimedCertificate}`}
                    alt="Certificate Preview"
                    className="w-full max-w-lg h-auto block shadow-md border border-[var(--border)]"
                  />
                  {claimedCertificateTxHash && (
                    <div className="mt-4 p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-center max-w-lg w-full">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-black text-emerald-500 uppercase tracking-wider">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        Permanently Verified on MST Blockchain
                      </div>
                      <div className="mt-2 text-xs text-[var(--text-muted)] flex flex-col items-center justify-center gap-2">
                        <div className="truncate max-w-full font-mono text-[10px] bg-[var(--surface-hover)] border border-[var(--border)] px-2 py-1 rounded">
                          <span className="font-semibold text-[var(--text)] font-sans mr-1">Tx Hash:</span>
                          {claimedCertificateTxHash}
                        </div>
                        <a
                          href={`https://mstscan.com/tx/${claimedCertificateTxHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-500 hover:text-amber-600 font-extrabold hover:underline text-[11px] shrink-0"
                        >
                          View on Explorer &rarr;
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-8 w-full max-w-md flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => {
                    if (claimedCertificate) {
                      handleDownloadCertificate(claimedCertificate);
                    } else {
                      showToast("Certificate URL not found", "error");
                    }
                  }}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 px-6 py-4 text-sm font-extrabold text-white transition-all shadow-lg shadow-orange-500/20 hover:scale-[1.02] cursor-pointer"
                >
                  Download Certificate
                </button>

                <button
                  onClick={() => setIsClaimModalOpen(false)}
                  className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--bg-muted)] px-6 py-4 text-sm font-bold text-[var(--text)] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAllocationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] my-8">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-4 shrink-0">
              <h3 className="text-lg font-black text-[var(--text)]">
                {allocationStatus?.status === "REJECTED" ? "Resubmit Payment" : "Request Course Allocation"}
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
                const roleStr = (liveRole || user?.role || "").toLowerCase().replace(/[-_\s]/g, "");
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
                const discountPercent = userDiscount || 0;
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
                          name: user?.fullName || allocationForm.accountHolderName,
                          email: user?.email,
                          contact: user?.phone,
                        }}
                        onSuccess={(verifyResult) => {
                          setPaymentProfile({
                            isPaymentVerified: true,
                            hasTransactionId: true,
                          });
                          setIsAllocationModalOpen(false);
                          if (verifyResult?.success && verifyResult?.verified && verifyResult?.message) {
                            setPaymentSuccessData(verifyResult);
                          } else {
                            showToast("Payment verified successfully!", "success");
                          }
                        }}
                        onError={(msg) => {
                          showToast(msg, "error");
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
                    Upload payment screenshot (Max 5MB){" "}
                    {allocationStatus?.status === "REJECTED" && allocationStatus.paymentScreenshotUrl ? null : (
                      <span className="text-mst-red">*</span>
                    )}
                  </label>
                  <div className={`flex items-center gap-3 w-full min-w-0 rounded-lg border ${allocationErrors.paymentScreenshotUrl ? 'border-red-500' : 'border-[var(--border)]'} bg-[var(--bg-muted)] px-3 py-1.5`}>
                    <label
                      htmlFor="screenshotUploadInput"
                      className="cursor-pointer rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[10px] font-bold text-[var(--text)] hover:bg-[var(--border)] transition-all shrink-0 shadow-sm"
                    >
                      Choose File
                    </label>
                    <span className="text-[10px] text-[var(--text-muted)] min-w-0 flex-1 truncate">
                      {screenshotFileName ? screenshotFileName : "No file chosen"}
                    </span>
                    <input
                      id="screenshotUploadInput"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleScreenshotUpload}
                    />
                  </div>
                  {allocationStatus?.status === "REJECTED" && allocationStatus.paymentScreenshotUrl && !allocationErrors.paymentScreenshotUrl && (
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">Leave empty to keep your previous screenshot.</p>
                  )}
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
                  {isSubmittingAllocation
                    ? (allocationStatus?.status === "REJECTED" ? 'Resubmitting...' : 'Submitting...')
                    : (allocationStatus?.status === "REJECTED" ? 'Resubmit Payment' : 'Request Allocation')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPostLoginPaymentPopup && (() => {
        const roleStr = (liveRole || user?.role || "").toLowerCase().replace(/[-_\s]/g, "");
        let pricing = { name: "Student", base: 19999 };
        if (roleStr === "courseonly" || roleStr === "ojt") {
          pricing = { name: "OJT", base: 4999 };
        } else if (roleStr === "workingprofessional" || roleStr === "web3enthusiast" || roleStr === "normal") {
          pricing = { name: "Web3 Enthusiast", base: 24999 };
        } else if (roleStr === "validator") {
          pricing = { name: "Validator", base: 9999 };
        }

        const base = pricing.base;
        const discountPercent = userDiscount || 0;
        const discountAmount = (base * discountPercent) / 100;
        const discountedAmount = base - discountAmount;
        const gstAmount = discountedAmount * 0.18;
        const totalPayable = discountedAmount + gstAmount;

        return (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xl relative">
              <button
                type="button"
                onClick={() => setShowPostLoginPaymentPopup(false)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--border)]/50 transition"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-start gap-3 mb-3.5 pr-8">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mst-red text-white shadow-sm">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[var(--text)] tracking-tight">
                    Complete Payment
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Optional - activate your plan now, or do it later from your dashboard.
                  </p>
                </div>
              </div>

              <div className="mb-3.5 rounded-xl bg-green-500/10 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-green-700 dark:text-green-400">
                Account created! Complete your payment below to activate {pricing.name}, or skip and pay later.
              </div>

              <div className="space-y-3">
                {/* Bank Details Card */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm text-left">
                  <div className="flex items-center gap-3 mb-3.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm"
                      style={{ backgroundColor: '#eaf2ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
                    >
                      <Landmark className="h-5 w-5" strokeWidth={2.3} />
                    </div>
                    <div>
                      <h4 className="text-sm sm:text-base font-extrabold text-[var(--text)] tracking-tight">
                        Bank Details
                      </h4>
                      <p className="text-xs text-[var(--text-muted)]">
                        Transfer the amount to the below account details
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-1">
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

                {/* Plan Summary Card */}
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
                              -₹{discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
                </div>

                <div className="space-y-2.5 pt-0.5">
                  <RazorpayPayButton
                    amountInPaise={Math.round(totalPayable * 100)}
                    description={`Masterstroke Academy - ${pricing.name}`}
                    label={`Pay ₹${totalPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Now with Razorpay`}
                    prefill={{
                      name: user?.fullName,
                      email: user?.email,
                      contact: user?.phone,
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-mst-red to-red-600 py-3 text-sm font-bold text-white shadow-lg shadow-mst-red/20 transition hover:shadow-mst-red/40 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
                    onSuccess={(verifyResult) => {
                      setPaymentProfile({
                        isPaymentVerified: true,
                        hasTransactionId: true,
                      });
                      setShowPostLoginPaymentPopup(false);
                      if (verifyResult?.success && verifyResult?.verified && verifyResult?.message) {
                        setPaymentSuccessData(verifyResult);
                      } else {
                        showToast("Payment verified successfully!", "success");
                      }
                    }}
                    onError={(msg) => {
                      showToast(msg, "error");
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPostLoginPaymentPopup(false)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] py-2.5 text-sm font-semibold text-[var(--text-muted)] transition hover:border-mst-red hover:text-[var(--text)]"
                  >
                    Skip for now
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <PaymentSuccessModal
        data={paymentSuccessData}
        onClose={() => setPaymentSuccessData(null)}
      />

      {showRegPopup && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-2xl relative">
            <button
              onClick={() => {
                localStorage.removeItem("justRegisteredCompleted");
                setShowRegPopup(false);
              }}
              className="absolute right-4 top-4 rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--border)]/50 transition"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mst-red/10 text-mst-red mb-4">
              <User size={32} />
            </div>
            <h3 className="text-xl font-black text-[var(--text)]">Complete Your Profile</h3>
            <p className="text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
              Registration complete! Please fill in your mobile number, social links, and other details to complete your profile setup.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={handleCompleteProfileClick}
                className="w-full rounded-2xl bg-mst-red py-3.5 text-sm font-bold text-white shadow-lg shadow-mst-red/20 hover:brightness-110 transition-all"
              >
                Complete Profile
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem("justRegisteredCompleted");
                  setShowRegPopup(false);
                }}
                className="w-full rounded-2xl border border-[var(--border)] py-3 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-muted)] transition"
              >
                Decide Later
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md transition-all duration-300 ${toast.type === "success"
          ? "border-green-500/30 bg-emerald-950/95 text-emerald-400"
          : "border-red-500/30 bg-red-950/95 text-red-400"
          }`}>
          {toast.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-400" />
          )}
          <span className="text-sm font-extrabold">{toast.message}</span>
        </div>
      )}
    </>
  );
}
