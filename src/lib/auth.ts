"use client";

export type UserRole = "student" | "validator" | "non-validator" | "admin" | "COURSE_ONLY" | "ADMIN" | "STUDENT" | "VALIDATOR" | "WORKING_PROFESSIONAL" | "working-professional" | "course_only" | "working_professional" | "tutor" | "TUTOR";

export type BlockchainLevel = "Beginner" | "Intermediate" | "Expert";

export interface CourseDiscount {
  role: UserRole;
  discount: number;
  selfDiscount?: number;
}

export interface AuthUser {
  id: string;
  email: string;
  password?: string;
  fullName: string;
  role: UserRole;
  backendRole?: string;
  phone?: string;
  college?: string;
  collegeOther?: string;
  blockchainLevel?: BlockchainLevel;
  linkedin?: string;
  github?: string;
  walletAddress?: string;
  portfolio?: string;
  profilePhoto?: string;
  profileImage?: string;
  profileImageUrl?: string;
  registeredAt?: string;
  isActive?: boolean;
  isStudentVerified?: boolean;
  studentVerificationStatus?: string;
  studentRejectionNote?: string;
  createdAt?: string;
  updatedAt?: string;
  cvFile?: string;
  cvFileName?: string;
  resume?: string;
  resumeUrl?: string;
  transactionId?: string;
  referralPercentage?: number;
  courseDiscounts?: CourseDiscount[];
  isPaymentVerified?: boolean;
  discountPercentage?: number;
}

export interface RegisterStudentInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  college: string;
  collegeOther?: string;
  idCardFile: File;
  referralCode?: string;
  transactionId?: string;
  gstNumber?: string;
  recaptchaToken?: string;
}

export interface RegisterValidatorInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  organization?: string;
  idCardFile?: File;
  referralCode?: string;
  transactionId?: string;
  gstNumber?: string;
  recaptchaToken?: string;
}

export interface RegisterNonValidatorInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  blockchainLevel?: BlockchainLevel;
  referralCode?: string;
  transactionId?: string;
  gstNumber?: string;
  recaptchaToken?: string;
}

const SESSION_KEY = "mst-academy-session";
const USERS_KEY = "mst-academy-users";
// Must match the cookie name the middleware reads.
const SESSION_COOKIE = "mst-session";
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export const DEMO_ADMIN_EMAIL = "abc@gmail.com";
export const DEMO_ADMIN_PASSWORD = "ABC123";

export const COLLEGES = [
  "MIT World Peace University, Pune",
  "D. Y. Patil College of Engineering, Akurdi, Pune",
  "Pimpri Chinchwad College of Engineering, Pune",
  "Vishwakarma Institute and University, Pune",
  "Nutan Maharashtra Institute of Engineering and Technology, Pune",
  "MIT Art, Design and Technology University, Pune",
  "B. M. S. College of Engineering (BMSCE), Bengaluru",
  "Vidyashilp University, Bengaluru",
  "REVA University, Bengaluru",
  "Jain University Global Campus, Kanakapura",
  "Vidyavardhaka College of Engineering, Mysuru",
  "Other",
] as const;

export const BLOCKCHAIN_LEVELS: BlockchainLevel[] = [
  "Beginner",
  "Intermediate",
  "Expert",
];

export const DEMO_FEES = {
  // Fellowship track pricing
  validator: 9999,
  student: 19999,
  normal: 24999,
  // Course-only plan (no fraction / no internship)
  courseOnly: 4999,
} as const;

function loadUsers(): AuthUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as AuthUser[]) : [];
  } catch {
    return [];
  }
}

export function getAllUsers(): AuthUser[] {
  return loadUsers();
}

function saveUsers(users: AuthUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isAdminCredentials(email: string, password: string): boolean {
  return email === "admin4@gmail.com";
}

export function getSession(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

// The middleware gates protected routes on a cookie, but the session itself
// lives in localStorage and the backend's own session cookie is set on a
// different origin (course-api.*), so neither is visible to middleware. Mirror
// the session into a first-party cookie purely so navigation works.
//
// This is a navigation guard, NOT access control - it is client-writable by
// design. Real enforcement stays on the backend, which rejects unauthenticated
// API calls regardless of what this cookie says.
function setSessionCookie(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${SESSION_COOKIE}=1; Path=/; Max-Age=${SESSION_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

export function setSession(user: AuthUser | null) {
  if (user) {
    const raw = user as AuthUser & { _id?: string; name?: string; paymentVerified?: boolean };
    const normalized: AuthUser = {
      id: raw.id || raw._id || "",
      email: raw.email || "",
      fullName: raw.fullName || raw.name || raw.email || "Learner",
      role: raw.role,
      backendRole: raw.backendRole,
      phone: raw.phone,
      college: raw.college,
      collegeOther: raw.collegeOther,
      blockchainLevel: raw.blockchainLevel,
      linkedin: raw.linkedin,
      github: raw.github,
      walletAddress: raw.walletAddress,
      portfolio: raw.portfolio,
      profilePhoto: raw.profilePhoto,
      profileImage: raw.profileImage,
      profileImageUrl: raw.profileImageUrl,
      registeredAt: raw.registeredAt,
      isActive: raw.isActive,
      isStudentVerified: raw.isStudentVerified,
      studentVerificationStatus: raw.studentVerificationStatus,
      studentRejectionNote: raw.studentRejectionNote,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      cvFile: raw.cvFile,
      cvFileName: raw.cvFileName,
      resume: raw.resume,
      resumeUrl: raw.resumeUrl,
      transactionId: raw.transactionId,
      referralPercentage: raw.referralPercentage,
      courseDiscounts: raw.courseDiscounts,
      isPaymentVerified: raw.isPaymentVerified ?? raw.paymentVerified,
      discountPercentage: raw.discountPercentage,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
    setSessionCookie(true);
  } else {
    localStorage.removeItem(SESSION_KEY);
    setSessionCookie(false);
  }
}

export function isAdminUser(user?: AuthUser | null): boolean {
  const u = user ?? getSession();
  if (!u) return false;
  const r = canonicalRole(u.backendRole || u.role || "");
  return r === "admin" || r === "s-admin" || r === "superadmin" || r === "super-admin";
}

export async function login(
  email: string,
  password: string,
  requestedRole?: UserRole
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  if (isAdminCredentials(email, password)) {
    try {
      const baseURL = process.env.NEXT_PUBLIC_BASE_URL;
      const response = await fetch(`${baseURL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      if (!response.ok) {
        return { ok: false, error: "Incorrect admin credentials or server error." };
      }

      const data = await response.json();

      const token = data.accessToken || data.token || (data.data && data.data.token) || (data.data && data.data.accessToken);
      if (token) {
        localStorage.setItem("admin-token", token);
      }

      const admin: AuthUser = {
        id: "admin-live",
        email: email,
        password: password,
        fullName: "Admin",
        role: "admin",
        registeredAt: new Date().toISOString(),
      };
      setSession(admin);
      return { ok: true, user: admin };
    } catch (err) {
      return { ok: false, error: "Failed to connect to admin API." };
    }
  }

  const users = loadUsers();
  const found = users.find((u) => normalizeEmail(u.email) === normalizeEmail(email));
  if (!found) {
    return { ok: false, error: "No account found. Please register first." };
  }

  if (found.isActive === false) {
    return { ok: false, error: "Your account has been blocked. Please coordinate with support." };
  }

  if (found.password !== password) {
    return { ok: false, error: "Incorrect password." };
  }

  setSession(found);
  return { ok: true, user: found };
}

export function logout() {
  setSession(null);
}

export async function registerStudent(
  input: RegisterStudentInput
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
    const formData = new FormData();
    formData.append("fullName", input.fullName);
    formData.append("email", input.email);
    formData.append("password", input.password);
    formData.append("mobileNumber", input.phone);
    formData.append("collegeName", input.college);
    formData.append("idCardImage", input.idCardFile);
    if (input.referralCode) {
      formData.append("referralCode", input.referralCode);
    }
    if (input.transactionId) {
      formData.append("transactionId", input.transactionId);
    }
    if (input.gstNumber) {
      formData.append("GSTIN", input.gstNumber);
    }
    if (input.recaptchaToken) {
      formData.append("recaptchaToken", input.recaptchaToken);
    }

    const response = await fetch(`${baseURL}/api/auth/register-student`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      return { ok: false, error: data.message || "Student registration failed" };
    }

    const studentData = data.student || data.user || data;
    const authUser: AuthUser = {
      id: studentData.id || studentData._id || `user-${Date.now()}`,
      email: studentData.email || input.email,
      fullName: studentData.name || input.fullName,
      role: studentData.role || "STUDENT",
      phone: studentData.mobileNumber || input.phone,
      college: studentData.collegeName || input.college,
      registeredAt: new Date().toISOString(),
      transactionId: studentData.transactionId || input.transactionId,
      discountPercentage: studentData.discountPercentage || 0,
    };

    setSession(authUser);

    return { ok: true, user: authUser };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to connect to student registration API." };
  }
}

export async function registerValidator(
  input: RegisterValidatorInput
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";

    const payload = {
      name: input.fullName,
      email: input.email,
      password: input.password,
      mobileNumber: input.phone,
      ...(input.referralCode ? { referralCode: input.referralCode } : {}),
      ...(input.transactionId ? { transactionId: input.transactionId } : {}),
      ...(input.gstNumber ? { GSTIN: input.gstNumber } : {}),
      ...(input.recaptchaToken ? { recaptchaToken: input.recaptchaToken } : {}),
    };

    const response = await fetch(`${baseURL}/api/auth/register-validator`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      return { ok: false, error: data.message || "Validator registration failed" };
    }

    const validatorData = data.admin || data.validator || data.user || data;
    const authUser: AuthUser = {
      id: validatorData.id || validatorData._id || `user-${Date.now()}`,
      email: validatorData.email || input.email,
      fullName: validatorData.name || input.fullName,
      role: validatorData.role || "VALIDATOR",
      phone: input.phone,
      registeredAt: new Date().toISOString(),
      transactionId: validatorData.transactionId || input.transactionId,
      discountPercentage: validatorData.discountPercentage || 0,
    };

    setSession(authUser);

    return { ok: true, user: authUser };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to connect to validator registration API." };
  }
}

export async function registerNonValidator(
  input: RegisterNonValidatorInput
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
    const response = await fetch(`${baseURL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.fullName,
        email: input.email,
        password: input.password,
        referralCode: input.referralCode,
        transactionId: input.transactionId,
        GSTIN: input.gstNumber,
        mobileNumber: input.phone,
        ...(input.recaptchaToken ? { recaptchaToken: input.recaptchaToken } : {}),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { ok: false, error: data.message || "Registration failed" };
    }

    const registeredUser = data.user || data;
    const authUser: AuthUser = {
      id: registeredUser.id || registeredUser._id || `user-${Date.now()}`,
      email: registeredUser.email || input.email,
      fullName: registeredUser.name || input.fullName,
      role: registeredUser.role || "COURSE_ONLY",
      phone: input.phone,
      registeredAt: new Date().toISOString(),
      transactionId: registeredUser.transactionId || input.transactionId,
      discountPercentage: registeredUser.discountPercentage || 0,
    };

    setSession(authUser);

    return { ok: true, user: authUser };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to connect to registration API." };
  }
}

export async function registerWorkingProfessional(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  referralCode?: string;
  transactionId?: string;
  gstNumber?: string;
  recaptchaToken?: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
    const response = await fetch(`${baseURL}/api/auth/register-working-professional`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.fullName,
        email: input.email,
        password: input.password,
        referralCode: input.referralCode,
        transactionId: input.transactionId,
        GSTIN: input.gstNumber,
        mobileNumber: input.phone,
        ...(input.recaptchaToken ? { recaptchaToken: input.recaptchaToken } : {}),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { ok: false, error: data.message || "Registration failed" };
    }

    const registeredUser = data.user || data;
    const authUser: AuthUser = {
      id: registeredUser.id || registeredUser._id || `user-${Date.now()}`,
      email: registeredUser.email || input.email,
      fullName: registeredUser.name || input.fullName,
      role: registeredUser.role || "WORKING_PROFESSIONAL",
      phone: input.phone,
      registeredAt: new Date().toISOString(),
      transactionId: registeredUser.transactionId || input.transactionId,
      discountPercentage: registeredUser.discountPercentage || 0,
    };

    setSession(authUser);

    return { ok: true, user: authUser };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to connect to registration API." };
  }
}

export async function registerAdmin(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  referralCode?: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
    const response = await fetch(`${baseURL}/api/auth/register-admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.fullName,
        email: input.email,
        password: input.password,
        referralCode: input.referralCode,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { ok: false, error: data.message || "Admin registration failed" };
    }

    const adminData = data.admin || data.user || data;
    const authUser: AuthUser = {
      id: adminData.id || adminData._id || `user-${Date.now()}`,
      email: adminData.email || input.email,
      fullName: adminData.name || input.fullName,
      role: adminData.role || "ADMIN",
      phone: input.phone,
      registeredAt: new Date().toISOString(),
    };

    setSession(authUser);
    return { ok: true, user: authUser };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to connect to admin registration API." };
  }
}

export function getReferralPercentageForRole(role?: string): number {
  if (!role) return 2.5;
  const raw = String(role).trim().toUpperCase();
  const normalized = raw.replace(/[-_\s]+/g, "");

  // COURSE_ONLY / OJT -> 10%
  if (raw === "COURSE_ONLY" || raw === "COURSE ONLY" || raw === "OJT" || normalized === "COURSEONLY" || normalized === "OJT") {
    return 10;
  }

  // WORKING_PROFESSIONAL / WEB3 ENTHUSIAST -> 2%
  if (
    raw === "WORKING_PROFESSIONAL" ||
    raw === "WORKING PROFESSIONAL" ||
    raw === "WEB3_ENTHUSIAST" ||
    raw === "WEB3 ENTHUSIAST" ||
    normalized === "WORKINGPROFESSIONAL" ||
    normalized === "WEB3ENTHUSIAST"
  ) {
    return 2;
  }

  // VALIDATOR -> 5%
  if (raw === "VALIDATOR" || normalized === "VALIDATOR") {
    return 5;
  }

  // STUDENT -> 2.5%
  if (raw === "STUDENT" || normalized === "STUDENT") {
    return 2.5;
  }

  return 2.5;
}

export function roleLabel(role: UserRole | string): string {
  if (!role) return "Student";
  const raw = String(role).trim().toUpperCase();
  const normalized = raw.replace(/[-_\s]+/g, "");

  if (raw === "COURSE_ONLY" || raw === "COURSE ONLY" || normalized === "COURSEONLY" || raw === "OJT") {
    return "OJT";
  }
  if (
    raw === "WORKING_PROFESSIONAL" ||
    raw === "WORKING PROFESSIONAL" ||
    raw === "NON-VALIDATOR" ||
    raw === "NON_VALIDATOR" ||
    raw === "WEB3_ENTHUSIAST" ||
    raw === "WEB3 ENTHUSIAST" ||
    normalized === "WORKINGPROFESSIONAL" ||
    normalized === "WEB3ENTHUSIAST" ||
    normalized === "NONVALIDATOR"
  ) {
    return "Web3 Enthusiast";
  }
  if (raw === "VALIDATOR" || normalized === "VALIDATOR") {
    return "Validator";
  }
  if (raw === "STUDENT" || normalized === "STUDENT") {
    return "Student";
  }
  if (raw === "ADMIN" || raw === "S_ADMIN" || raw === "SUPERADMIN" || raw === "SUPER_ADMIN" || normalized === "SUPERADMIN") {
    return "Admin";
  }
  if (raw === "TUTOR") {
    return "Tutor";
  }
  return String(role).charAt(0).toUpperCase() + String(role).slice(1).toLowerCase();
}

export function dashboardPath(role: UserRole | string | undefined): string {
  if (!role) return "/dashboard/non-validator";
  const r = canonicalRole(String(role));
  if (r === "admin" || r === "s-admin" || r === "superadmin" || r === "super-admin") {
    return "/dashboard/admin";
  }
  switch (r) {
    case "student":
      return "/dashboard/student";
    case "tutor":
      return "/dashboard/tutor";
    case "validator":
      return "/dashboard/validator";
    case "non-validator":
    case "course-only":
      return "/dashboard/non-validator";
    case "working-professional":
      return "/dashboard/working-professional";
    default:
      return "/dashboard/non-validator";
  }
}

// Backend roles arrive in several shapes for the same role (COURSE_ONLY,
// working_professional, working-professional). Collapse them to a single
// canonical form so a role check never fails on punctuation alone.
function canonicalRole(role: string): string {
  return role.trim().toLowerCase().replace(/[\s_]+/g, "-");
}

export function canAccessDashboard(role: UserRole | string): boolean {
  const user = getSession();
  if (!user) return false;
  const userRole = canonicalRole(user.backendRole || user.role || "");
  if (userRole === "admin" || userRole === "s-admin" || userRole === "superadmin" || userRole === "super-admin") return true;
  if (userRole === canonicalRole(role)) return true;
  // COURSE_ONLY is the backend name for the non-validator dashboard.
  return userRole === "course-only" && canonicalRole(role) === "non-validator";
}

export function updateUser(id: string, updates: Partial<AuthUser>) {
  const users = loadUsers();
  const index = users.findIndex((u) => u.id === id);
  if (index !== -1) {
    users[index] = { ...users[index], ...updates };
    saveUsers(users);
  }
  
  const session = getSession();
  if (session?.id === id) {
    setSession({ ...session, ...updates });
  }
}

