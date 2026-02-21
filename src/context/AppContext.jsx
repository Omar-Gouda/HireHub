import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  createSeedData,
  DEFAULT_ORGANIZATION,
  EMPLOYMENT_TYPES,
  JOB_STATUSES,
  ROLE_LABELS,
  ROLES,
  SENIORITY_OPTIONS,
  SUBMISSION_STATUSES,
  TICKET_STATUSES,
  TICKET_TYPES,
  WORK_MODELS,
  generateIdealApplicantSummary
} from "../utils/constants";
import { generateUniqueEmail, isEmailUnique } from "../utils/email";
import {
  canChangeJobStatus,
  canDeleteJob,
  canEditJob,
  canManageUsers,
  canSetOffLimits,
  hasPermission
} from "../utils/permissions";
import { globalSearch } from "../utils/search";

const STORAGE_KEY = "hirehub_data_v1";
const AUTH_PERSISTENT_KEY = "hirehub_auth_persistent_v1";
const AUTH_SESSION_KEY = "hirehub_auth_session_v1";
const THEME_KEY = "hirehub_theme_v1";
const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:4000/api").replace(
  /\/$/,
  ""
);

const AppContext = createContext(null);

function nowIso() {
  return new Date().toISOString();
}

function makeId(prefix) {
  const random = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}`.toUpperCase();
}

function compensationValue(salaryMin, salaryMax, employmentType) {
  const min = String(salaryMin || "").trim();
  const max = String(salaryMax || "").trim();
  if (!min && !max) return "";
  const prefix = employmentType === "Contract" ? "$/hr " : "$ ";
  if (min && max) return `${prefix}${min} - ${max}`;
  return `${prefix}${min || max}`;
}

function normalizeJobRecord(job) {
  const employmentType = EMPLOYMENT_TYPES.includes(job.employmentType)
    ? job.employmentType
    : String(job.type || "").toLowerCase().includes("contract")
      ? "Contract"
      : "FTE";
  const workModel = WORK_MODELS.includes(job.workModel) ? job.workModel : "Hybrid";
  const mustHaveSkills = job.mustHaveSkills || "";
  const niceToHaveSkills = job.niceToHaveSkills || "";
  const title = job.title || "";
  const idealApplicant =
    job.idealApplicant ||
    generateIdealApplicantSummary({ title, mustHaveSkills, niceToHaveSkills });

  return {
    ...job,
    employmentType,
    contractDuration: job.contractDuration || "",
    salaryMin: job.salaryMin || "",
    salaryMax: job.salaryMax || "",
    location: job.location || "",
    startDate: job.startDate || "",
    workModel,
    mustHaveSkills,
    niceToHaveSkills,
    idealApplicant,
    type: employmentType,
    value: job.value || compensationValue(job.salaryMin, job.salaryMax, employmentType)
  };
}

function normalizeApplicantRecord(applicant, users) {
  let ownerUserId = applicant.profileCreatedByUserId || "";
  if (!ownerUserId && applicant.profileCreatedBy) {
    ownerUserId = users.find((user) => user.fullName === applicant.profileCreatedBy)?.id || "";
  }
  return {
    ...applicant,
    profileCreatedByUserId: ownerUserId
  };
}

function normalizeTicketRecord(ticket) {
  const status = TICKET_STATUSES.includes(ticket.status) ? ticket.status : "Opened";
  const type = TICKET_TYPES.some((item) => item.value === ticket.type)
    ? ticket.type
    : "feedback";
  return {
    ...ticket,
    type,
    status,
    subject: ticket.subject || "Ticket request",
    description: ticket.description || "",
    requestorId: ticket.requestorId || "",
    requestorName: ticket.requestorName || "",
    targetUserId: ticket.targetUserId || ticket.requestorId || "",
    targetUserName: ticket.targetUserName || ticket.requestorName || "",
    requestedChanges: ticket.requestedChanges || {
      email: "",
      role: "",
      title: "",
      accessNote: ""
    },
    assignedToUserId: ticket.assignedToUserId || "",
    assignedToName: ticket.assignedToName || "",
    createdAt: ticket.createdAt || nowIso(),
    updatedAt: ticket.updatedAt || nowIso(),
    activities: Array.isArray(ticket.activities) ? ticket.activities : []
  };
}

function normalizeDataShape(payload) {
  const users = payload.users || [];
  return {
    ...payload,
    users,
    jobs: (payload.jobs || []).map(normalizeJobRecord),
    applicants: (payload.applicants || []).map((item) => normalizeApplicantRecord(item, users)),
    submissions: payload.submissions || [],
    activities: payload.activities || [],
    todos: payload.todos || {},
    applicantNotes: payload.applicantNotes || [],
    reports: payload.reports || [],
    tickets: (payload.tickets || []).map(normalizeTicketRecord),
    notifications: (payload.notifications || []).map((item) => ({
      ...item,
      read: Boolean(item.read)
    })),
    messages: (payload.messages || []).map((item) => ({
      ...item,
      readByRecipient: Boolean(item.readByRecipient)
    }))
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeDataShape(createSeedData());
    const parsed = JSON.parse(raw);
    if (!parsed.users || !parsed.jobs || !parsed.applicants || !parsed.submissions) {
      return normalizeDataShape(createSeedData());
    }
    return normalizeDataShape(parsed);
  } catch {
    return normalizeDataShape(createSeedData());
  }
}

function loadAuth() {
  return (
    localStorage.getItem(AUTH_PERSISTENT_KEY) ||
    sessionStorage.getItem(AUTH_SESSION_KEY) ||
    null
  );
}

function loadTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === "dark" ? "dark" : "light";
}

function isStrongPassword(password) {
  if (!password || password.length < 10) return false;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  return hasLetter && hasNumber && hasSymbol;
}

function appendActivity(prev, activity) {
  const enriched = {
    id: makeId("ACT"),
    createdAt: nowIso(),
    ...activity
  };
  return {
    ...prev,
    activities: [enriched, ...(prev.activities || [])].slice(0, 400)
  };
}

function appendNotifications(prev, notifications) {
  const entries = notifications
    .filter((item) => item?.userId)
    .map((item) => ({
      id: makeId("NTF"),
      createdAt: nowIso(),
      read: false,
      ...item
    }));
  if (entries.length === 0) return prev;
  return {
    ...prev,
    notifications: [...entries, ...(prev.notifications || [])].slice(0, 800)
  };
}

function getRelevantSubmissions(state, user) {
  if (!user) return [];
  if (user.role === "admin") return state.submissions;
  if (user.role === "client") {
    const orgJobIds = new Set(
      state.jobs
        .filter((job) => job.organization === user.organization)
        .map((job) => job.id)
    );
    return state.submissions.filter((submission) => orgJobIds.has(submission.jobId));
  }
  if (user.role === "resource_manager") {
    return state.submissions.filter((submission) => submission.leadUserId === user.id);
  }
  return state.submissions;
}

function getAllowedStatusTargets(user, submission, job) {
  if (!user || !submission) return [];
  if (user.role === "admin") {
    return SUBMISSION_STATUSES.filter((status) => status !== submission.status);
  }
  if (user.role === "client") {
    if (job?.organization !== user.organization) return [];
    return SUBMISSION_STATUSES.filter((status) => status !== submission.status);
  }
  if (user.role === "marketing_manager") {
    if (submission.status === "Shortlisted" || submission.status === "Submitted") {
      return ["Interviewed", "Rejected"].filter((status) => status !== submission.status);
    }
    if (submission.status === "Interviewed") {
      return ["Rejected"];
    }
    return [];
  }
  return [];
}

function canResourceManagerRemoveShortlist(user, submission) {
  return Boolean(
    user &&
      submission &&
      user.role === "resource_manager" &&
      submission.leadUserId === user.id &&
      submission.status === "Shortlisted"
  );
}

function canAssignTickets(user) {
  return Boolean(user?.role === "admin");
}

function canHandleTicket(user, ticket) {
  if (!user || !ticket) return false;
  if (user.role === "admin") return true;
  return user.role === "deputy" && ticket.assignedToUserId === user.id;
}

function canViewTicket(user, ticket) {
  if (!user || !ticket) return false;
  if (user.role === "admin") return true;
  if (ticket.requestorId === user.id) return true;
  return user.role === "deputy" && ticket.assignedToUserId === user.id;
}

function createTicketActivity(actor, action, note = "") {
  return {
    id: makeId("TKA"),
    actorId: actor?.id || "",
    actorName: actor?.fullName || "System",
    action,
    note,
    createdAt: nowIso()
  };
}

function summarizeSubmissionMetrics(list) {
  const shortlisted = list.filter((item) => item.status === "Shortlisted").length;
  const submitted = list.filter((item) => item.status === "Submitted").length;
  const interviewed = list.filter((item) => item.status === "Interviewed").length;
  const assigned = list.filter((item) => item.status === "Assigned").length;
  const rejected = list.filter((item) => item.status === "Rejected").length;
  const conversion = submitted ? Math.round((assigned / submitted) * 100) : 0;
  return { shortlisted, submitted, interviewed, assigned, rejected, conversion };
}

function toArchiveDateParts(dateString) {
  const date = new Date(dateString);
  const year = String(date.getFullYear());
  const month = date.toLocaleString(undefined, { month: "long" });
  const day = String(date.getDate()).padStart(2, "0");
  return { year, month, day };
}

function sameCalendarDay(a, b) {
  const first = new Date(a);
  const second = new Date(b);
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

export function AppProvider({ children }) {
  const [data, setData] = useState(loadData);
  const [currentUserId, setCurrentUserId] = useState(loadAuth);
  const [theme, setTheme] = useState(loadTheme);
  const [chatPanel, setChatPanel] = useState({ isOpen: false, targetUserId: null });
  const [isServerHydrated, setIsServerHydrated] = useState(false);
  const syncTimerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`${API_BASE}/state`);
        if (!response.ok) return;
        const serverState = await response.json();
        if (!cancelled && Array.isArray(serverState?.users) && serverState.users.length > 0) {
          setData(normalizeDataShape(serverState));
        }
      } catch {
        // Keep local-first mode when backend is unavailable.
      } finally {
        if (!cancelled) setIsServerHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (!isServerHydrated) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      fetch(`${API_BASE}/state`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).catch(() => {});
    }, 350);
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [data, isServerHydrated]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  const currentUser = useMemo(
    () => data.users.find((user) => user.id === currentUserId) || null,
    [data.users, currentUserId]
  );

  const persistAuth = (userId, keepSignedIn) => {
    localStorage.removeItem(AUTH_PERSISTENT_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    if (!userId) return;
    if (keepSignedIn) {
      localStorage.setItem(AUTH_PERSISTENT_KEY, userId);
    } else {
      sessionStorage.setItem(AUTH_SESSION_KEY, userId);
    }
  };

  const login = (email, password, keepSignedIn) => {
    const found = data.users.find(
      (user) =>
        user.email.toLowerCase() === email.toLowerCase().trim() &&
        user.password === password
    );
    if (!found) return { ok: false, error: "Invalid credentials." };
    setCurrentUserId(found.id);
    persistAuth(found.id, keepSignedIn);
    setData((prev) =>
      appendActivity(prev, {
        userId: found.id,
        type: "auth",
        title: "Logged into HireHub",
        path: "/"
      })
    );
    return { ok: true, user: found };
  };

  const logout = () => {
    setCurrentUserId(null);
    setChatPanel({ isOpen: false, targetUserId: null });
    persistAuth(null, false);
  };

  const registerUser = (payload) => {
    if (!payload.fullName?.trim()) return { ok: false, error: "Full name is required." };
    if (!isStrongPassword(payload.password)) {
      return {
        ok: false,
        error:
          "Password must be at least 10 characters and include letters, numbers, and symbols."
      };
    }
    if (payload.password !== payload.confirmPassword) {
      return { ok: false, error: "Password and confirm password must match." };
    }

    const email = generateUniqueEmail(
      payload.fullName,
      data.users.map((user) => user.email)
    );

    const role = "resource_manager";

    const newUser = {
      id: makeId("USR"),
      fullName: payload.fullName.trim(),
      preferredName: payload.fullName.trim().split(" ")[0],
      email,
      password: payload.password,
      role,
      title: ROLE_LABELS[role],
      seniority: payload.seniority || "Junior",
      organization: payload.organization?.trim() || DEFAULT_ORGANIZATION,
      phone: payload.phone?.trim() || "",
      location: {
        country: payload.country?.trim() || "",
        state: payload.state?.trim() || "",
        city: payload.city?.trim() || ""
      },
      organizationLocation: "",
      linkedin: payload.linkedin?.trim() || "",
      socialLinks: payload.socialLinks?.trim() || "",
      createdByAdmin: false,
      firstLoginCompleted: true,
      hasCompletedTutorial: false,
      createdAt: nowIso()
    };

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          users: [newUser, ...prev.users]
        },
        {
          userId: newUser.id,
          type: "auth",
          title: "Created an account",
          path: "/profile"
        }
      )
    );
    setCurrentUserId(newUser.id);
    persistAuth(newUser.id, true);
    return { ok: true, user: newUser };
  };

  const createUserByAdmin = (input) => {
    if (!canManageUsers(currentUser)) {
      return { ok: false, error: "Only admins can create accounts." };
    }

    const role = ROLES.includes(input.role) ? input.role : "resource_manager";
    const generatedEmail = generateUniqueEmail(
      input.fullName,
      data.users.map((user) => user.email)
    );

    const newUser = {
      id: makeId("USR"),
      fullName: input.fullName?.trim() || "New Team Member",
      preferredName: input.fullName?.trim()?.split(" ")[0] || "Member",
      email: generatedEmail,
      password: input.password || "Welcome@1234",
      role,
      title: input.title?.trim() || ROLE_LABELS[role],
      seniority: input.seniority || "Junior",
      organization:
        role === "client"
          ? input.organization?.trim() || "Client Organization"
          : input.organization?.trim() || DEFAULT_ORGANIZATION,
      phone: input.phone?.trim() || "",
      location: {
        country: input.country?.trim() || "",
        state: input.state?.trim() || "",
        city: input.city?.trim() || ""
      },
      organizationLocation: input.organizationLocation?.trim() || "",
      linkedin: input.linkedin?.trim() || "",
      socialLinks: input.socialLinks?.trim() || "",
      createdByAdmin: true,
      firstLoginCompleted: false,
      hasCompletedTutorial: false,
      createdAt: nowIso()
    };

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          users: [newUser, ...prev.users]
        },
        {
          userId: currentUser.id,
          type: "users",
          title: `Created ${newUser.fullName}'s account`,
          path: "/contacts"
        }
      )
    );
    return { ok: true, user: newUser };
  };

  const updateUser = (userId, updates) => {
    const target = data.users.find((user) => user.id === userId);
    if (!target) return { ok: false, error: "User not found." };
    if (!currentUser) return { ok: false, error: "Unauthorized." };

    const isSelf = currentUser.id === userId;
    const isAdmin = canManageUsers(currentUser);
    if (!isSelf && !isAdmin) {
      return { ok: false, error: "You can only edit your own profile." };
    }

    if (!isAdmin) {
      delete updates.role;
      delete updates.title;
      delete updates.seniority;
      delete updates.email;
      delete updates.fullName;
    }

    if (updates.password && !isStrongPassword(updates.password)) {
      return {
        ok: false,
        error:
          "Password must be at least 10 characters and include letters, numbers, and symbols."
      };
    }

    const sanitized = { ...updates };
    if (sanitized.preferredName !== undefined) {
      sanitized.preferredName = sanitized.preferredName.trim();
    }

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          users: prev.users.map((user) => {
            if (user.id !== userId) return user;
            return {
              ...user,
              ...sanitized,
              location: sanitized.location
                ? { ...user.location, ...sanitized.location }
                : user.location
            };
          })
        },
        {
          userId: currentUser.id,
          type: "profile",
          title: isSelf ? "Updated personal profile" : `Updated ${target.fullName}'s profile`,
          path: isSelf ? "/profile" : `/profile/${target.id}`
        }
      )
    );
    return { ok: true };
  };

  const completeFirstLogin = (updates) => {
    if (!currentUser) return { ok: false, error: "Unauthorized." };
    return updateUser(currentUser.id, {
      ...updates,
      firstLoginCompleted: true
    });
  };

  const markTutorialComplete = () => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      users: prev.users.map((user) =>
        user.id === currentUser.id ? { ...user, hasCompletedTutorial: true } : user
      )
    }));
  };

  const updateUserEmail = (userId, newEmail) => {
    if (!canManageUsers(currentUser)) {
      return { ok: false, error: "Only admins can change user emails." };
    }
    if (!newEmail.toLowerCase().endsWith("@hirehub.com")) {
      return { ok: false, error: "Email domain must be @hirehub.com." };
    }
    if (
      !isEmailUnique(
        newEmail,
        data.users.map((user) => user.email),
        data.users.find((user) => user.id === userId)?.email || ""
      )
    ) {
      return { ok: false, error: "Email already exists." };
    }

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          users: prev.users.map((user) =>
            user.id === userId ? { ...user, email: newEmail.trim().toLowerCase() } : user
          )
        },
        {
          userId: currentUser.id,
          type: "users",
          title: `Updated email for user ${userId}`,
          path: "/contacts"
        }
      )
    );
    return { ok: true };
  };

  const removeUser = (userId) => {
    if (!canManageUsers(currentUser)) {
      return { ok: false, error: "Only admins can remove accounts." };
    }
    if (userId === currentUser.id) {
      return { ok: false, error: "Admin cannot delete own account." };
    }
    const target = data.users.find((user) => user.id === userId);
    if (!target) return { ok: false, error: "User not found." };
    setData((prev) =>
      appendActivity(
        {
          ...prev,
          users: prev.users.filter((user) => user.id !== userId)
        },
        {
          userId: currentUser.id,
          type: "users",
          title: `Removed account for ${target.fullName}`,
          path: "/contacts"
        }
      )
    );
    return { ok: true };
  };

  const createJob = (jobInput) => {
    if (!currentUser || !hasPermission(currentUser, "jobs.create")) {
      return { ok: false, error: "You do not have access to create jobs." };
    }
    if (!jobInput.title?.trim() || !jobInput.company?.trim()) {
      return { ok: false, error: "Title and Company are mandatory." };
    }

    const rawJob = {
      id: `JOB-${Math.floor(Math.random() * 9000 + 1000)}`,
      title: jobInput.title.trim(),
      company: jobInput.company.trim(),
      ownerId: currentUser.id,
      ownerName: currentUser.fullName,
      organization:
        currentUser.role === "client"
          ? currentUser.organization
          : jobInput.organization?.trim() || currentUser.organization || DEFAULT_ORGANIZATION,
      employmentType: EMPLOYMENT_TYPES.includes(jobInput.employmentType)
        ? jobInput.employmentType
        : "FTE",
      contractDuration: jobInput.contractDuration?.trim() || "",
      salaryMin: jobInput.salaryMin?.trim() || "",
      salaryMax: jobInput.salaryMax?.trim() || "",
      location: jobInput.location?.trim() || "",
      startDate: jobInput.startDate?.trim() || "",
      workModel: WORK_MODELS.includes(jobInput.workModel) ? jobInput.workModel : "Hybrid",
      mustHaveSkills: jobInput.mustHaveSkills?.trim() || "",
      niceToHaveSkills: jobInput.niceToHaveSkills?.trim() || "",
      description: jobInput.description?.trim() || "",
      status: JOB_STATUSES.includes(jobInput.status) ? jobInput.status : "Opened",
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    const newJob = normalizeJobRecord(rawJob);

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          jobs: [newJob, ...prev.jobs]
        },
        {
          userId: currentUser.id,
          type: "jobs",
          title: `Created job ${newJob.title}`,
          path: "/jobs"
        }
      )
    );
    return { ok: true, job: newJob };
  };

  const updateJob = (jobId, patch) => {
    const target = data.jobs.find((job) => job.id === jobId);
    if (!target) return { ok: false, error: "Job not found." };
    if (!canEditJob(currentUser, target)) {
      return { ok: false, error: "You do not have access to edit this job." };
    }

    const sanitized = { ...patch, updatedAt: nowIso() };
    if (currentUser.role === "client") {
      sanitized.organization = currentUser.organization;
    }

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          jobs: prev.jobs.map((job) => {
            if (job.id !== jobId) return job;
            return normalizeJobRecord({ ...job, ...sanitized });
          })
        },
        {
          userId: currentUser.id,
          type: "jobs",
          title: `Updated job ${target.title}`,
          path: "/jobs"
        }
      )
    );
    return { ok: true };
  };

  const deleteJob = (jobId) => {
    const target = data.jobs.find((job) => job.id === jobId);
    if (!target) return { ok: false, error: "Job not found." };
    if (!canDeleteJob(currentUser, target)) {
      return { ok: false, error: "You do not have access to delete this job." };
    }

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          jobs: prev.jobs.filter((job) => job.id !== jobId)
        },
        {
          userId: currentUser.id,
          type: "jobs",
          title: `Removed job ${target.title}`,
          path: "/jobs"
        }
      )
    );
    return { ok: true };
  };

  const updateJobStatus = (jobId, status) => {
    const target = data.jobs.find((job) => job.id === jobId);
    if (!target) return { ok: false, error: "Job not found." };
    if (!JOB_STATUSES.includes(status)) return { ok: false, error: "Invalid status." };
    if (!canChangeJobStatus(currentUser, target)) {
      return { ok: false, error: "You do not have access to update this status." };
    }
    return updateJob(jobId, { status });
  };

  const createApplicant = (payload) => {
    if (
      !currentUser ||
      (!hasPermission(currentUser, "resources.create") &&
        !hasPermission(currentUser, "resources.manage.all"))
    ) {
      return { ok: false, error: "You do not have access to create applicants." };
    }
    if (!payload.fullName?.trim()) return { ok: false, error: "Applicant name is required." };

    const applicant = {
      id: makeId("APP"),
      fullName: payload.fullName.trim(),
      title: payload.title?.trim() || "",
      seniority: payload.seniority?.trim() || "",
      email: payload.email?.trim() || "",
      phone: payload.phone?.trim() || "",
      linkedin: payload.linkedin?.trim() || "",
      github: payload.github?.trim() || "",
      location: payload.location?.trim() || "",
      resumeText: payload.resumeText?.trim() || "",
      resumeHistory: payload.resumeHistory || [],
      workedWithUsBefore: Boolean(payload.workedWithUsBefore),
      offLimits: false,
      offLimitsReason: "",
      lastContactDate: nowIso(),
      lastContactBy: currentUser.fullName,
      profileCreatedDate: nowIso(),
      profileCreatedBy: currentUser.fullName,
      profileCreatedByUserId: currentUser.id
    };

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          applicants: [applicant, ...prev.applicants]
        },
        {
          userId: currentUser.id,
          type: "resources",
          title: `Created applicant profile for ${applicant.fullName}`,
          path: `/resources/${applicant.id}`
        }
      )
    );
    return { ok: true, applicant };
  };

  const updateApplicant = (applicantId, patch) => {
    const target = data.applicants.find((item) => item.id === applicantId);
    if (!target) return { ok: false, error: "Applicant not found." };
    if (
      !currentUser ||
      (!hasPermission(currentUser, "resources.edit") &&
        !hasPermission(currentUser, "resources.manage.all"))
    ) {
      return { ok: false, error: "You do not have access to update applicants." };
    }

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          applicants: prev.applicants.map((item) =>
            item.id === applicantId
              ? {
                  ...item,
                  ...patch,
                  lastContactDate: nowIso(),
                  lastContactBy: currentUser.fullName
                }
              : item
          )
        },
        {
          userId: currentUser.id,
          type: "resources",
          title: `Updated applicant ${target.fullName}`,
          path: `/resources/${applicantId}`
        }
      )
    );
    return { ok: true };
  };

  const uploadResumeToApplicant = (applicantId, resumePayload) => {
    const target = data.applicants.find((item) => item.id === applicantId);
    if (!target) return { ok: false, error: "Applicant not found." };

    const hasAccess =
      hasPermission(currentUser, "resources.upload.resume") ||
      hasPermission(currentUser, "resources.manage.all");
    if (!hasAccess) return { ok: false, error: "You do not have access to upload resumes." };

    const historyItem = {
      id: makeId("RV"),
      uploadedAt: nowIso(),
      uploadedBy: currentUser.fullName,
      fileName: resumePayload.fileName,
      parser: resumePayload.parser || "text",
      textLength: resumePayload.text?.length || 0
    };

    setData((prev) =>
      appendActivity(
        {
          ...prev,
          applicants: prev.applicants.map((item) => {
            if (item.id !== applicantId) return item;
            return {
              ...item,
              ...resumePayload.autofill,
              resumeText: resumePayload.text || item.resumeText,
              resumeHistory: [historyItem, ...(item.resumeHistory || [])],
              lastContactDate: nowIso(),
              lastContactBy: currentUser.fullName
            };
          })
        },
        {
          userId: currentUser.id,
          type: "resources",
          title: `Uploaded resume for ${target.fullName}`,
          path: `/resources/${applicantId}`
        }
      )
    );

    return { ok: true };
  };

  const setApplicantOffLimits = (applicantId, offLimits, reason) => {
    if (!canSetOffLimits(currentUser)) {
      return { ok: false, error: "Only admins and clients can update off limits status." };
    }
    return updateApplicant(applicantId, {
      offLimits: Boolean(offLimits),
      offLimitsReason: offLimits ? reason || "No reason provided." : ""
    });
  };

  const addApplicantNote = (applicantId, text) => {
    if (!currentUser) return { ok: false, error: "Unauthorized." };
    if (!text?.trim()) return { ok: false, error: "Note text is required." };
    const applicant = data.applicants.find((item) => item.id === applicantId);
    if (!applicant) return { ok: false, error: "Applicant not found." };

    const note = {
      id: makeId("NOTE"),
      applicantId,
      authorId: currentUser.id,
      authorName: currentUser.fullName,
      text: text.trim(),
      createdAt: nowIso()
    };

    setData((prev) => {
      let next = {
        ...prev,
        applicantNotes: [note, ...(prev.applicantNotes || [])]
      };
      next = appendActivity(next, {
        userId: currentUser.id,
        type: "resource-note",
        title: `Added note on ${applicant.fullName}`,
        path: `/resources/${applicantId}`
      });
      return appendNotifications(next, [
        {
          userId: applicant.profileCreatedByUserId,
          triggeredByUserId: currentUser.id,
          type: "resource-note",
          title: "Resource Note Added",
          message: `${currentUser.fullName} added a note on ${applicant.fullName}.`,
          path: `/resources/${applicantId}`
        }
      ]);
    });

    return { ok: true, note };
  };

  const createSubmission = (payload) => {
    if (!currentUser || !hasPermission(currentUser, "submissions.create")) {
      return { ok: false, error: "You do not have access to create submissions." };
    }
    if (!payload.applicantId || !payload.jobId) {
      return { ok: false, error: "Applicant and Job are required." };
    }

    const submission = {
      id: makeId("SUB"),
      applicantId: payload.applicantId,
      jobId: payload.jobId,
      leadUserId: payload.leadUserId || currentUser.id,
      status: "Shortlisted",
      marketingQualified: Boolean(payload.marketingQualified),
      clientRating: payload.clientRating || null,
      clientNotes: payload.clientNotes || "",
      createdAt: nowIso(),
      updatedAt: nowIso()
    };

    const marketingManagers = data.users
      .filter((user) => user.role === "marketing_manager")
      .map((user) => user.id);

    setData((prev) => {
      let next = appendActivity(
        {
          ...prev,
          submissions: [submission, ...prev.submissions]
        },
        {
          userId: currentUser.id,
          type: "submission",
          title: "Created a candidate shortlist entry",
          path: "/jobs"
        }
      );
      return appendNotifications(
        next,
        marketingManagers.map((userId) => ({
          userId,
          triggeredByUserId: currentUser.id,
          type: "submission-status",
          title: "New Shortlisted Applicant",
          message: `${currentUser.fullName} shortlisted an applicant for ${payload.jobId}.`,
          path: `/resources/${payload.applicantId}`
        }))
      );
    });
    return { ok: true, submission };
  };

  const getAllowedSubmissionStatuses = (submission) => {
    const job = data.jobs.find((item) => item.id === submission?.jobId);
    return getAllowedStatusTargets(currentUser, submission, job);
  };

  const updateSubmissionStatus = (submissionId, status, notes = "") => {
    if (!SUBMISSION_STATUSES.includes(status)) {
      return { ok: false, error: "Invalid status." };
    }
    const target = data.submissions.find((item) => item.id === submissionId);
    if (!target) return { ok: false, error: "Submission not found." };
    const job = data.jobs.find((item) => item.id === target.jobId);
    const allowedTargets = getAllowedStatusTargets(currentUser, target, job);
    if (!allowedTargets.includes(status)) {
      return {
        ok: false,
        error:
          "You are not allowed to update this status. Marketing managers can only set Interviewed or Rejected. Resource managers can only remove mistaken shortlist entries."
      };
    }

    setData((prev) => {
      const submission = prev.submissions.find((item) => item.id === submissionId);
      const submissionJob = prev.jobs.find((item) => item.id === submission?.jobId);
      const applicant = prev.applicants.find((item) => item.id === submission?.applicantId);
      const oldStatus = submission?.status;

      let next = appendActivity(
        {
          ...prev,
          submissions: prev.submissions.map((item) =>
            item.id === submissionId
              ? {
                  ...item,
                  status,
                  clientNotes: notes || item.clientNotes,
                  marketingQualified:
                    currentUser.role === "marketing_manager"
                      ? status === "Interviewed"
                      : item.marketingQualified,
                  updatedAt: nowIso()
                }
              : item
          )
        },
        {
          userId: currentUser.id,
          type: "submission",
          title: `Updated submission status to ${status}`,
          path: "/jobs"
        }
      );

      const recipients = Array.from(
        new Set([submission?.leadUserId, submissionJob?.ownerId].filter(Boolean))
      );
      next = appendNotifications(
        next,
        recipients
          .filter((recipient) => recipient !== currentUser.id)
          .map((recipient) => ({
            userId: recipient,
            triggeredByUserId: currentUser.id,
            type: "submission-status",
            title: "Submission Status Changed",
            message: `${applicant?.fullName || "Applicant"} moved from ${oldStatus} to ${status}.`,
            path: `/resources/${submission?.applicantId || ""}`
          }))
      );
      return next;
    });

    return { ok: true };
  };

  const removeFromShortlist = (submissionId) => {
    const target = data.submissions.find((item) => item.id === submissionId);
    if (!target) return { ok: false, error: "Submission not found." };
    if (!canResourceManagerRemoveShortlist(currentUser, target)) {
      return {
        ok: false,
        error: "Only the resource manager who shortlisted can remove it before handoff."
      };
    }

    setData((prev) => {
      const submission = prev.submissions.find((item) => item.id === submissionId);
      const applicant = prev.applicants.find((item) => item.id === submission?.applicantId);
      let next = appendActivity(
        {
          ...prev,
          submissions: prev.submissions.filter((item) => item.id !== submissionId)
        },
        {
          userId: currentUser.id,
          type: "submission",
          title: `Returned ${applicant?.fullName || "applicant"} to long list`,
          path: `/resources/${submission?.applicantId || ""}`
        }
      );
      next = appendNotifications(next, [
        {
          userId: submission?.leadUserId,
          triggeredByUserId: currentUser.id,
          type: "submission-status",
          title: "Shortlist Entry Removed",
          message: `${applicant?.fullName || "Applicant"} was returned to long list.`,
          path: `/resources/${submission?.applicantId || ""}`
        }
      ]);
      return next;
    });
    return { ok: true };
  };

  const rateSubmission = (submissionId, rating, notes) => {
    if (
      !currentUser ||
      (!hasPermission(currentUser, "submissions.rate") &&
        !hasPermission(currentUser, "submissions.status.update"))
    ) {
      return { ok: false, error: "You do not have access to rate submissions." };
    }
    setData((prev) => {
      const target = prev.submissions.find((item) => item.id === submissionId);
      if (!target) return prev;
      let next = {
        ...prev,
        submissions: prev.submissions.map((item) =>
          item.id === submissionId
            ? {
                ...item,
                clientRating: Number(rating),
                clientNotes: notes || "",
                updatedAt: nowIso()
              }
            : item
        )
      };
      next = appendActivity(next, {
        userId: currentUser.id,
        type: "submission",
        title: "Rated a shortlisted applicant",
        path: "/jobs"
      });
      next = appendNotifications(next, [
        {
          userId: target.leadUserId,
          triggeredByUserId: currentUser.id,
          type: "submission-rating",
          title: "Submission Rated",
          message: `${currentUser.fullName} rated a submission (${rating}/5).`,
          path: `/resources/${target.applicantId}`
        }
      ]);
      return next;
    });
    return { ok: true };
  };

  const sendMessage = (toUserId, text) => {
    if (!currentUser) return { ok: false, error: "Unauthorized." };
    if (!toUserId) return { ok: false, error: "Select a user to chat with." };
    if (!text?.trim()) return { ok: false, error: "Message cannot be empty." };

    const message = {
      id: makeId("MSG"),
      fromUserId: currentUser.id,
      toUserId,
      text: text.trim(),
      createdAt: nowIso(),
      readByRecipient: false
    };

    setData((prev) => {
      let next = {
        ...prev,
        messages: [...(prev.messages || []), message]
      };
      next = appendActivity(next, {
        userId: currentUser.id,
        type: "chat",
        title: "Sent a direct message",
        path: "/contacts"
      });
      next = appendNotifications(next, [
        {
          userId: toUserId,
          triggeredByUserId: currentUser.id,
          type: "chat",
          title: "New Chat Message",
          message: `${currentUser.fullName}: ${message.text.slice(0, 120)}`,
          path: "/contacts"
        }
      ]);
      return next;
    });

    return { ok: true, message };
  };

  const markConversationRead = (otherUserId) => {
    if (!currentUser || !otherUserId) return;
    setData((prev) => ({
      ...prev,
      messages: (prev.messages || []).map((item) => {
        if (item.toUserId === currentUser.id && item.fromUserId === otherUserId) {
          return { ...item, readByRecipient: true };
        }
        return item;
      }),
      notifications: (prev.notifications || []).map((item) => {
        if (
          item.userId === currentUser.id &&
          item.type === "chat" &&
          item.triggeredByUserId === otherUserId
        ) {
          return { ...item, read: true };
        }
        return item;
      })
    }));
  };

  const openChatWithUser = (targetUserId = null) => {
    setChatPanel((prev) => ({
      isOpen: true,
      targetUserId: targetUserId || prev.targetUserId || null
    }));
    if (targetUserId) markConversationRead(targetUserId);
  };

  const closeChatPanel = () => setChatPanel((prev) => ({ ...prev, isOpen: false }));

  const setChatTargetUser = (targetUserId) => {
    setChatPanel({ isOpen: true, targetUserId });
    if (targetUserId) markConversationRead(targetUserId);
  };

  const markNotificationRead = (notificationId) => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((item) =>
        item.id === notificationId && item.userId === currentUser.id
          ? { ...item, read: true }
          : item
      )
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((item) =>
        item.userId === currentUser.id ? { ...item, read: true } : item
      )
    }));
  };

  const addTodo = (text) => {
    if (!currentUser || !text?.trim()) return;
    setData((prev) => {
      const existing = prev.todos[currentUser.id] || [];
      return {
        ...prev,
        todos: {
          ...prev.todos,
          [currentUser.id]: [
            ...existing,
            { id: makeId("TODO"), text: text.trim(), done: false }
          ]
        }
      };
    });
  };

  const toggleTodo = (todoId) => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      todos: {
        ...prev.todos,
        [currentUser.id]: (prev.todos[currentUser.id] || []).map((todo) =>
          todo.id === todoId ? { ...todo, done: !todo.done } : todo
        )
      }
    }));
  };

  const removeTodo = (todoId) => {
    if (!currentUser) return;
    setData((prev) => ({
      ...prev,
      todos: {
        ...prev.todos,
        [currentUser.id]: (prev.todos[currentUser.id] || []).filter(
          (todo) => todo.id !== todoId
        )
      }
    }));
  };

  const createTicket = (input) => {
    if (!currentUser) return { ok: false, error: "Unauthorized." };

    const type = TICKET_TYPES.some((item) => item.value === input.type)
      ? input.type
      : "feedback";
    const subject = input.subject?.trim() || "Ticket request";
    const description = input.description?.trim() || "";
    const targetUserId = input.targetUserId || currentUser.id;
    const targetUser = data.users.find((user) => user.id === targetUserId) || currentUser;

    const ticket = normalizeTicketRecord({
      id: makeId("TKT"),
      type,
      status: "Opened",
      subject,
      description,
      requestorId: currentUser.id,
      requestorName: currentUser.fullName,
      targetUserId: targetUser.id,
      targetUserName: targetUser.fullName,
      requestedChanges: {
        email: input.requestedChanges?.email?.trim() || "",
        role: input.requestedChanges?.role?.trim() || "",
        title: input.requestedChanges?.title?.trim() || "",
        accessNote: input.requestedChanges?.accessNote?.trim() || ""
      },
      assignedToUserId: "",
      assignedToName: "",
      activities: [createTicketActivity(currentUser, "Ticket created", description)]
    });

    const notifyIds = data.users
      .filter((user) => user.role === "admin")
      .map((user) => user.id);

    setData((prev) => {
      let next = appendActivity(
        {
          ...prev,
          tickets: [ticket, ...(prev.tickets || [])]
        },
        {
          userId: currentUser.id,
          type: "ticket",
          title: `Created ticket ${ticket.id}`,
          path: "/tickets"
        }
      );
      next = appendNotifications(
        next,
        notifyIds
          .filter((userId) => userId !== currentUser.id)
          .map((userId) => ({
            userId,
            triggeredByUserId: currentUser.id,
            type: "ticket",
            title: "New Ticket Request",
            message: `${currentUser.fullName} opened ${ticket.id}: ${ticket.subject}`,
            path: "/tickets"
          }))
      );
      return next;
    });

    return { ok: true, ticket };
  };

  const assignTicket = (ticketId, deputyUserId) => {
    if (!canAssignTickets(currentUser)) {
      return { ok: false, error: "Only admins can assign tickets." };
    }
    const ticket = data.tickets.find((item) => item.id === ticketId);
    if (!ticket) return { ok: false, error: "Ticket not found." };
    const deputy = data.users.find((user) => user.id === deputyUserId && user.role === "deputy");
    if (!deputy) return { ok: false, error: "Invalid deputy user." };

    setData((prev) => {
      let next = {
        ...prev,
        tickets: (prev.tickets || []).map((item) => {
          if (item.id !== ticketId) return item;
          return {
            ...item,
            status: item.status === "Opened" ? "In Progress" : item.status,
            assignedToUserId: deputy.id,
            assignedToName: deputy.fullName,
            updatedAt: nowIso(),
            activities: [
              createTicketActivity(
                currentUser,
                "Assigned to deputy",
                `${deputy.fullName} assigned`
              ),
              ...(item.activities || [])
            ]
          };
        })
      };
      next = appendNotifications(next, [
        {
          userId: deputy.id,
          triggeredByUserId: currentUser.id,
          type: "ticket",
          title: "Ticket Assigned",
          message: `${ticket.id} was assigned to you.`,
          path: "/tickets"
        },
        {
          userId: ticket.requestorId,
          triggeredByUserId: currentUser.id,
          type: "ticket",
          title: "Ticket Assignment Updated",
          message: `${ticket.id} assigned to Deputy ${deputy.fullName}.`,
          path: "/tickets"
        }
      ]);
      return appendActivity(next, {
        userId: currentUser.id,
        type: "ticket",
        title: `Assigned ${ticket.id} to ${deputy.fullName}`,
        path: "/tickets"
      });
    });

    return { ok: true };
  };

  const updateTicketStatus = (ticketId, status, note = "", resolution = {}) => {
    if (!TICKET_STATUSES.includes(status)) return { ok: false, error: "Invalid ticket status." };
    const ticket = data.tickets.find((item) => item.id === ticketId);
    if (!ticket) return { ok: false, error: "Ticket not found." };
    if (!canHandleTicket(currentUser, ticket)) {
      return { ok: false, error: "Only admin or assigned deputy can update this ticket." };
    }

    const targetUser = data.users.find((user) => user.id === ticket.targetUserId);
    if (!targetUser) return { ok: false, error: "Target user not found." };

    let userPatch = {};
    if (status === "Closed") {
      if (ticket.type === "email_change") {
        const nextEmail = String(
          resolution.email || ticket.requestedChanges?.email || ""
        ).trim().toLowerCase();
        if (!nextEmail) return { ok: false, error: "Provide an email to close this ticket." };
        if (!nextEmail.endsWith("@hirehub.com")) {
          return { ok: false, error: "Email must use @hirehub.com domain." };
        }
        if (
          !isEmailUnique(
            nextEmail,
            data.users.map((user) => user.email),
            targetUser.email
          )
        ) {
          return { ok: false, error: "Email already exists." };
        }
        userPatch.email = nextEmail;
      }

      if (ticket.type === "access_change") {
        const requestedRole = String(
          resolution.role || ticket.requestedChanges?.role || ""
        ).trim();
        const requestedTitle = String(
          resolution.title || ticket.requestedChanges?.title || ""
        ).trim();

        if (requestedRole && ROLES.includes(requestedRole)) {
          userPatch.role = requestedRole;
        }
        if (requestedTitle) {
          userPatch.title = requestedTitle;
        }
      }
    }

    setData((prev) => {
      let next = {
        ...prev,
        users: prev.users.map((user) =>
          user.id === ticket.targetUserId ? { ...user, ...userPatch } : user
        ),
        tickets: (prev.tickets || []).map((item) => {
          if (item.id !== ticketId) return item;
          return {
            ...item,
            status,
            updatedAt: nowIso(),
            activities: [
              createTicketActivity(
                currentUser,
                `Status changed to ${status}`,
                note || "Ticket updated"
              ),
              ...(item.activities || [])
            ]
          };
        })
      };

      next = appendNotifications(next, [
        {
          userId: ticket.requestorId,
          triggeredByUserId: currentUser.id,
          type: "ticket",
          title: "Ticket Updated",
          message: `${ticket.id} moved to ${status}.`,
          path: "/tickets"
        }
      ]);

      return appendActivity(next, {
        userId: currentUser.id,
        type: "ticket",
        title: `${ticket.id} set to ${status}`,
        path: "/tickets"
      });
    });

    return { ok: true };
  };

  const addTicketActivityNote = (ticketId, note) => {
    const ticket = data.tickets.find((item) => item.id === ticketId);
    if (!ticket) return { ok: false, error: "Ticket not found." };
    if (!canHandleTicket(currentUser, ticket)) {
      return { ok: false, error: "Only admin or assigned deputy can update this ticket." };
    }
    if (!note?.trim()) return { ok: false, error: "Note is required." };

    setData((prev) => {
      let next = {
        ...prev,
        tickets: (prev.tickets || []).map((item) =>
          item.id === ticketId
            ? {
                ...item,
                updatedAt: nowIso(),
                activities: [
                  createTicketActivity(currentUser, "Activity note added", note.trim()),
                  ...(item.activities || [])
                ]
              }
            : item
        )
      };
      next = appendNotifications(next, [
        {
          userId: ticket.requestorId,
          triggeredByUserId: currentUser.id,
          type: "ticket",
          title: "Ticket Activity Updated",
          message: `${ticket.id} received a new update.`,
          path: "/tickets"
        }
      ]);
      return next;
    });

    return { ok: true };
  };

  const requestEmailUpdate = (message) => {
    if (!currentUser) return;
    const extractedEmail = String(message || "").match(
      /[A-Z0-9._%+-]+@hirehub\.com/i
    )?.[0] || "";
    createTicket({
      type: "email_change",
      subject: "Email address change request",
      description: String(message || "").trim() || "User requested email update.",
      requestedChanges: {
        email: extractedEmail,
        role: "",
        title: "",
        accessNote: ""
      }
    });
  };

  const createReport = () => {
    if (!currentUser) return { ok: false, error: "Unauthorized." };

    const scopeSubmissions =
      currentUser.role === "admin"
        ? data.submissions
        : getRelevantSubmissions(data, currentUser);
    const metrics = summarizeSubmissionMetrics(scopeSubmissions);
    const activitiesCount =
      currentUser.role === "admin"
        ? data.activities.length
        : data.activities.filter((item) => item.userId === currentUser.id).length;
    const archiveDate = toArchiveDateParts(nowIso());

    const report = {
      id: makeId("RPT"),
      createdAt: nowIso(),
      createdByUserId: currentUser.id,
      createdBy: currentUser.fullName,
      scope: currentUser.role === "admin" ? "admin-all" : "user",
      ...metrics,
      activities: activitiesCount,
      archiveDate,
      extractedReports:
        currentUser.role === "admin"
          ? (data.reports || []).map((item) => ({
              id: item.id,
              createdAt: item.createdAt,
              createdBy: item.createdBy,
              submitted: item.submitted,
              assigned: item.assigned,
              conversion: item.conversion
            }))
          : []
    };

    const adminIds = data.users.filter((user) => user.role === "admin").map((user) => user.id);

    setData((prev) => {
      let next = appendActivity(
        {
          ...prev,
          reports: [report, ...(prev.reports || [])]
        },
        {
          userId: currentUser.id,
          type: "report",
          title:
            currentUser.role === "admin"
              ? "Generated global admin report"
              : "Generated personal report",
          path: "/reporting"
        }
      );

      if (currentUser.role !== "admin") {
        next = appendNotifications(
          next,
          adminIds.map((userId) => ({
            userId,
            triggeredByUserId: currentUser.id,
            type: "report",
            title: "New Team Report Created",
            message: `${currentUser.fullName} generated a report.`,
            path: "/reporting"
          }))
        );
      }

      return next;
    });

    return { ok: true, report };
  };

  const visibleJobs = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "admin") return data.jobs;
    if (currentUser.role === "client") {
      return data.jobs.filter((job) => job.organization === currentUser.organization);
    }
    return data.jobs;
  }, [currentUser, data.jobs]);

  const visibleSubmissions = useMemo(
    () => getRelevantSubmissions(data, currentUser),
    [data, currentUser]
  );

  const dashboardMetrics = useMemo(() => {
    const leadJobIds = new Set(visibleSubmissions.map((item) => item.jobId));
    const shortlisted = visibleSubmissions.filter((item) => item.status === "Shortlisted").length;
    const interviewed = visibleSubmissions.filter((item) => item.status === "Interviewed").length;
    const assigned = visibleSubmissions.filter((item) => item.status === "Assigned").length;
    const rejected = visibleSubmissions.filter((item) => item.status === "Rejected").length;
    return {
      leads: leadJobIds.size,
      shortlisted,
      interviewed,
      assigned,
      rejected
    };
  }, [visibleSubmissions]);

  const userActivities = useMemo(() => {
    if (!currentUser) return [];
    return data.activities.filter((item) => item.userId === currentUser.id).slice(0, 20);
  }, [data.activities, currentUser]);

  const allReports = useMemo(() => {
    return [...(data.reports || [])].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [data.reports]);

  const reportingScopeReports = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "admin") return allReports;
    return allReports.filter((item) => item.createdByUserId === currentUser.id);
  }, [allReports, currentUser]);

  const reportArchive = useMemo(() => {
    const now = nowIso();
    const today = reportingScopeReports.filter((item) => sameCalendarDay(item.createdAt, now));
    const archived = reportingScopeReports.filter((item) => !sameCalendarDay(item.createdAt, now));

    const grouped = archived.reduce((acc, report) => {
      const parts = report.archiveDate || toArchiveDateParts(report.createdAt);
      acc[parts.year] = acc[parts.year] || {};
      acc[parts.year][parts.month] = acc[parts.year][parts.month] || {};
      acc[parts.year][parts.month][parts.day] = acc[parts.year][parts.month][parts.day] || [];
      acc[parts.year][parts.month][parts.day].push(report);
      return acc;
    }, {});

    return { today, grouped };
  }, [reportingScopeReports]);

  const allTickets = useMemo(() => {
    return [...(data.tickets || [])].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [data.tickets]);

  const visibleTickets = useMemo(() => {
    if (!currentUser) return [];
    return allTickets.filter((ticket) => canViewTicket(currentUser, ticket));
  }, [allTickets, currentUser]);

  const deputyUsers = useMemo(
    () => data.users.filter((user) => user.role === "deputy"),
    [data.users]
  );

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return (data.notifications || [])
      .filter((item) => item.userId === currentUser.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [data.notifications, currentUser]);

  const unreadNotificationsCount = useMemo(
    () => userNotifications.filter((item) => !item.read).length,
    [userNotifications]
  );

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return (data.messages || []).filter(
      (item) => item.toUserId === currentUser.id && !item.readByRecipient
    ).length;
  }, [data.messages, currentUser]);

  const getConversationWithUser = (otherUserId) => {
    if (!currentUser || !otherUserId) return [];
    return (data.messages || [])
      .filter(
        (item) =>
          (item.fromUserId === currentUser.id && item.toUserId === otherUserId) ||
          (item.toUserId === currentUser.id && item.fromUserId === otherUserId)
      )
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  };

  const searchAcrossDatabase = (term) => globalSearch(term, data.users, data.applicants);

  const getUserById = (userId) => data.users.find((user) => user.id === userId) || null;
  const getApplicantById = (applicantId) =>
    data.applicants.find((applicant) => applicant.id === applicantId) || null;
  const getJobById = (jobId) => data.jobs.find((job) => job.id === jobId) || null;
  const getApplicantNotes = (applicantId) =>
    (data.applicantNotes || [])
      .filter((note) => note.applicantId === applicantId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const toggleTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));

  const value = {
    appName: "HireHub",
    theme,
    toggleTheme,
    users: data.users,
    jobs: data.jobs,
    applicants: data.applicants,
    submissions: data.submissions,
    activities: data.activities,
    applicantNotes: data.applicantNotes || [],
    reports: reportingScopeReports,
    allReports,
    reportArchive,
    tickets: visibleTickets,
    allTickets,
    deputyUsers,
    messages: data.messages || [],
    notifications: userNotifications,
    unreadNotificationsCount,
    unreadMessagesCount,
    todos: currentUser ? data.todos[currentUser.id] || [] : [],
    currentUser,
    chatPanel,
    isAuthenticated: Boolean(currentUser),
    isFirstLoginRequired: Boolean(currentUser?.createdByAdmin && !currentUser?.firstLoginCompleted),
    showTutorial: Boolean(currentUser && !currentUser.hasCompletedTutorial),
    roleOptions: ROLES,
    roleLabels: ROLE_LABELS,
    seniorityOptions: SENIORITY_OPTIONS,
    login,
    logout,
    registerUser,
    createUserByAdmin,
    updateUser,
    completeFirstLogin,
    markTutorialComplete,
    updateUserEmail,
    removeUser,
    createJob,
    updateJob,
    deleteJob,
    updateJobStatus,
    createApplicant,
    updateApplicant,
    uploadResumeToApplicant,
    setApplicantOffLimits,
    addApplicantNote,
    getApplicantNotes,
    createSubmission,
    updateSubmissionStatus,
    getAllowedSubmissionStatuses,
    removeFromShortlist,
    canRemoveFromShortlist: (submission) =>
      canResourceManagerRemoveShortlist(currentUser, submission),
    rateSubmission,
    sendMessage,
    openChatWithUser,
    closeChatPanel,
    setChatTargetUser,
    markConversationRead,
    getConversationWithUser,
    markNotificationRead,
    markAllNotificationsRead,
    addTodo,
    toggleTodo,
    removeTodo,
    requestEmailUpdate,
    createTicket,
    assignTicket,
    updateTicketStatus,
    addTicketActivityNote,
    canAssignTickets: canAssignTickets(currentUser),
    canHandleTicket: (ticket) => canHandleTicket(currentUser, ticket),
    createReport,
    searchAcrossDatabase,
    visibleJobs,
    visibleSubmissions,
    dashboardMetrics,
    userActivities,
    hasPermission: (permission) => hasPermission(currentUser, permission),
    canManageUsers: canManageUsers(currentUser),
    canEditJob: (job) => canEditJob(currentUser, job),
    canDeleteJob: (job) => canDeleteJob(currentUser, job),
    canChangeJobStatus: (job) => canChangeJobStatus(currentUser, job),
    canSetOffLimits: canSetOffLimits(currentUser),
    getUserById,
    getApplicantById,
    getJobById
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside AppProvider.");
  }
  return context;
}
