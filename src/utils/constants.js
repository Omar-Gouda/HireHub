export const APP_NAME = "HireHub";
export const DOMAIN = "hirehub.com";
export const DEFAULT_ORGANIZATION = "HireHub";

export const ROLE_LABELS = {
  admin: "Admin",
  deputy: "Deputy",
  client: "Client",
  marketing_manager: "Marketing Manager",
  resource_manager: "Resource Manager"
};

export const ROLES = Object.keys(ROLE_LABELS);

export const SENIORITY_OPTIONS = [
  "Junior",
  "Mid-Level",
  "Senior",
  "Lead",
  "Manager",
  "Director"
];

export const JOB_STATUSES = [
  "Opened",
  "Heads-Up",
  "Declined",
  "No More Submissions Needed",
  "Submitted to Client",
  "Client Interviewing",
  "Closed"
];

export const EMPLOYMENT_TYPES = ["FTE", "Contract"];

export const WORK_MODELS = ["Remote", "Hybrid", "On-site"];

export const SUBMISSION_STATUSES = [
  "Shortlisted",
  "Submitted",
  "Interviewed",
  "Assigned",
  "Rejected"
];

export const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/resources", label: "Resources" },
  { to: "/jobs", label: "Jobs" },
  { to: "/contacts", label: "Contacts" },
  { to: "/leads", label: "Leads" },
  { to: "/tickets", label: "Tickets" },
  { to: "/reporting", label: "Reporting" }
];

export const TICKET_STATUSES = ["Opened", "In Progress", "Closed", "Rejected"];

export const TICKET_TYPES = [
  { value: "email_change", label: "Change Email Address" },
  { value: "access_change", label: "Change Title / Role / Access" },
  { value: "feedback", label: "Give Feedback" }
];

const nowIso = () => new Date().toISOString();

function normalizeSkillList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function generateIdealApplicantSummary(job) {
  const title = job.title?.trim() || "This role";
  const mustHaves = normalizeSkillList(job.mustHaveSkills);
  const niceToHaves = normalizeSkillList(job.niceToHaveSkills);
  const mustSentence = mustHaves.length
    ? `Strong experience with ${mustHaves.join(", ")}`
    : "Strong core experience for the required stack";
  const niceSentence = niceToHaves.length
    ? `bonus points for ${niceToHaves.join(", ")}`
    : "bonus points for adjacent domain skills";
  return `${title} ideal applicant: ${mustSentence}, and ${niceSentence}.`;
}

export function createSeedData() {
  const createdAt = nowIso();

  const users = [
    {
      id: "u-admin-1",
      fullName: "Alex Rivera",
      preferredName: "Alex",
      email: "alex.rivera@hirehub.com",
      password: "Admin@1234",
      role: "admin",
      title: "Platform Administrator",
      seniority: "Director",
      organization: "HireHub",
      phone: "+1 555-100-1000",
      location: {
        country: "United States",
        state: "New York",
        city: "New York"
      },
      organizationLocation: "New York, USA",
      linkedin: "",
      socialLinks: "",
      createdByAdmin: false,
      firstLoginCompleted: true,
      hasCompletedTutorial: true,
      createdAt
    },
    {
      id: "u-deputy-1",
      fullName: "Nora Bennett",
      preferredName: "Nora",
      email: "nora.bennett@hirehub.com",
      password: "Deputy@1234",
      role: "deputy",
      title: "Deputy Operations Lead",
      seniority: "Lead",
      organization: "HireHub",
      phone: "+1 555-111-9100",
      location: {
        country: "United States",
        state: "Illinois",
        city: "Chicago"
      },
      organizationLocation: "Chicago, USA",
      linkedin: "",
      socialLinks: "",
      createdByAdmin: false,
      firstLoginCompleted: true,
      hasCompletedTutorial: true,
      createdAt
    },
    {
      id: "u-client-1",
      fullName: "Sara Khan",
      preferredName: "Sara",
      email: "sara.khan@hirehub.com",
      password: "Client@1234",
      role: "client",
      title: "Talent Partner",
      seniority: "Manager",
      organization: "RBC Bank",
      phone: "+1 555-200-2100",
      location: {
        country: "Canada",
        state: "Ontario",
        city: "Toronto"
      },
      organizationLocation: "Toronto, Canada",
      linkedin: "https://www.linkedin.com/in/sarakhan",
      socialLinks: "",
      createdByAdmin: false,
      firstLoginCompleted: true,
      hasCompletedTutorial: true,
      createdAt
    },
    {
      id: "u-mm-1",
      fullName: "Michael Chen",
      preferredName: "Michael",
      email: "michael.chen@hirehub.com",
      password: "Marketing@1234",
      role: "marketing_manager",
      title: "Marketing Manager",
      seniority: "Manager",
      organization: "HireHub",
      phone: "+1 555-300-2200",
      location: {
        country: "United States",
        state: "California",
        city: "San Francisco"
      },
      organizationLocation: "San Francisco, USA",
      linkedin: "",
      socialLinks: "",
      createdByAdmin: false,
      firstLoginCompleted: true,
      hasCompletedTutorial: true,
      createdAt
    },
    {
      id: "u-rm-1",
      fullName: "Lina Fernandez",
      preferredName: "Lina",
      email: "lina.fernandez@hirehub.com",
      password: "Resource@1234",
      role: "resource_manager",
      title: "Resource Manager",
      seniority: "Senior",
      organization: "HireHub",
      phone: "+1 555-400-2300",
      location: {
        country: "United States",
        state: "Texas",
        city: "Austin"
      },
      organizationLocation: "Austin, USA",
      linkedin: "https://www.linkedin.com/in/linafernandez",
      socialLinks: "",
      createdByAdmin: false,
      firstLoginCompleted: true,
      hasCompletedTutorial: true,
      createdAt
    }
  ];

  const jobs = [
    {
      id: "JOB-1024",
      title: "Senior React Engineer",
      company: "RBC Bank",
      ownerId: "u-client-1",
      ownerName: "Sara Khan",
      organization: "RBC Bank",
      employmentType: "Contract",
      contractDuration: "12 months",
      salaryMin: "90",
      salaryMax: "105",
      location: "Toronto, ON, Canada",
      startDate: "2026-03-15",
      workModel: "Hybrid",
      mustHaveSkills: "React, TypeScript, Redux, Jest",
      niceToHaveSkills: "Banking domain, Azure, GraphQL",
      description: "Lead front-end modernization for enterprise banking portal.",
      idealApplicant: generateIdealApplicantSummary({
        title: "Senior React Engineer",
        mustHaveSkills: "React, TypeScript, Redux, Jest",
        niceToHaveSkills: "Banking domain, Azure, GraphQL"
      }),
      status: "Opened",
      createdAt,
      updatedAt: createdAt
    },
    {
      id: "JOB-2090",
      title: "Data Analyst",
      company: "HireHub",
      ownerId: "u-admin-1",
      ownerName: "Alex Rivera",
      organization: "HireHub",
      employmentType: "FTE",
      contractDuration: "",
      salaryMin: "115000",
      salaryMax: "130000",
      location: "Austin, TX, USA",
      startDate: "2026-04-01",
      workModel: "Remote",
      mustHaveSkills: "SQL, Excel, Data Visualization",
      niceToHaveSkills: "Power BI, Python, Stakeholder reporting",
      description: "Support KPI and reporting data quality.",
      idealApplicant: generateIdealApplicantSummary({
        title: "Data Analyst",
        mustHaveSkills: "SQL, Excel, Data Visualization",
        niceToHaveSkills: "Power BI, Python, Stakeholder reporting"
      }),
      status: "Heads-Up",
      createdAt,
      updatedAt: createdAt
    }
  ];

  const applicants = [
    {
      id: "APP-001",
      fullName: "Jordan Alvarez",
      title: "React Developer",
      seniority: "Senior",
      email: "jordan.alvarez@email.com",
      phone: "+1 555-000-1001",
      linkedin: "https://linkedin.com/in/jordanalvarez",
      github: "https://github.com/jordanalvarez",
      location: "Miami, FL, USA",
      resumeText:
        "Senior React engineer with 8 years experience in TypeScript, GraphQL, Jest, and Azure.",
      resumeHistory: [
        {
          id: "rv-1",
          uploadedAt: createdAt,
          uploadedBy: "Lina Fernandez",
          fileName: "jordan_alvarez_resume.txt",
          textLength: 89
        }
      ],
      workedWithUsBefore: true,
      offLimits: false,
      offLimitsReason: "",
      lastContactDate: createdAt,
      lastContactBy: "Lina Fernandez",
      profileCreatedDate: createdAt,
      profileCreatedBy: "Lina Fernandez",
      profileCreatedByUserId: "u-rm-1"
    },
    {
      id: "APP-002",
      fullName: "Priya Nair",
      title: "Product Designer",
      seniority: "Mid-Level",
      email: "priya.nair@email.com",
      phone: "+1 555-000-1002",
      linkedin: "",
      github: "",
      location: "Toronto, ON, Canada",
      resumeText:
        "Product designer focused on fintech onboarding UX, user interviews, and Figma prototyping.",
      resumeHistory: [],
      workedWithUsBefore: false,
      offLimits: true,
      offLimitsReason: "Client request - do not submit this quarter.",
      lastContactDate: createdAt,
      lastContactBy: "Sara Khan",
      profileCreatedDate: createdAt,
      profileCreatedBy: "Sara Khan",
      profileCreatedByUserId: "u-client-1"
    }
  ];

  const submissions = [
    {
      id: "SUB-1",
      applicantId: "APP-001",
      jobId: "JOB-1024",
      leadUserId: "u-rm-1",
      status: "Submitted",
      clientRating: 4,
      clientNotes: "Strong communication and architecture depth.",
      marketingQualified: true,
      createdAt,
      updatedAt: createdAt
    },
    {
      id: "SUB-2",
      applicantId: "APP-002",
      jobId: "JOB-2090",
      leadUserId: "u-rm-1",
      status: "Rejected",
      clientRating: 2,
      clientNotes: "Portfolio fit mismatch for this role.",
      marketingQualified: false,
      createdAt,
      updatedAt: createdAt
    }
  ];

  const activities = [
    {
      id: "ACT-1",
      userId: "u-rm-1",
      type: "shortlist",
      title: "Shortlisted Jordan Alvarez for Senior React Engineer",
      path: "/resources/APP-001",
      createdAt
    },
    {
      id: "ACT-2",
      userId: "u-client-1",
      type: "review",
      title: "Reviewed submission for Jordan Alvarez",
      path: "/jobs",
      createdAt
    }
  ];

  const todos = {
    "u-admin-1": [
      { id: "TD-1", text: "Review new registrations", done: false },
      { id: "TD-2", text: "Audit off-limits applicants", done: true }
    ],
    "u-rm-1": [
      { id: "TD-3", text: "Upload 5 new resumes", done: false },
      { id: "TD-4", text: "Update KPI tracking", done: false }
    ]
  };

  const applicantNotes = [
    {
      id: "NOTE-1",
      applicantId: "APP-001",
      authorId: "u-rm-1",
      authorName: "Lina Fernandez",
      text: "Strong React architecture depth and clean communication style.",
      createdAt
    }
  ];

  const notifications = [
    {
      id: "NTF-1",
      userId: "u-rm-1",
      type: "submission-status",
      title: "Submission Status Updated",
      message: "Jordan Alvarez moved to Submitted for JOB-1024.",
      path: "/resources/APP-001",
      read: false,
      createdAt
    }
  ];

  const messages = [
    {
      id: "MSG-1",
      fromUserId: "u-client-1",
      toUserId: "u-rm-1",
      text: "Can you share two more React candidates for JOB-1024?",
      createdAt,
      readByRecipient: false
    }
  ];

  const reports = [
    {
      id: "RPT-1",
      createdAt: createdAt,
      createdByUserId: "u-rm-1",
      createdBy: "Lina Fernandez",
      scope: "user",
      shortlisted: 1,
      submitted: 1,
      interviewed: 0,
      assigned: 0,
      rejected: 1,
      conversion: 0,
      activities: 2,
      extractedReports: []
    }
  ];

  const tickets = [
    {
      id: "TKT-1",
      type: "email_change",
      status: "In Progress",
      subject: "Need email correction",
      description: "Please update my email to a corrected first name format.",
      requestorId: "u-rm-1",
      requestorName: "Lina Fernandez",
      targetUserId: "u-rm-1",
      targetUserName: "Lina Fernandez",
      requestedChanges: {
        email: "lina.fernandez2@hirehub.com",
        role: "",
        title: "",
        accessNote: ""
      },
      assignedToUserId: "u-deputy-1",
      assignedToName: "Nora Bennett",
      createdAt,
      updatedAt: createdAt,
      activities: [
        {
          id: "TKA-1",
          actorId: "u-rm-1",
          actorName: "Lina Fernandez",
          action: "Ticket created",
          note: "Requested email update",
          createdAt
        },
        {
          id: "TKA-2",
          actorId: "u-admin-1",
          actorName: "Alex Rivera",
          action: "Assigned to deputy",
          note: "Nora Bennett assigned",
          createdAt
        }
      ]
    }
  ];

  return {
    users,
    jobs,
    applicants,
    submissions,
    activities,
    todos,
    applicantNotes,
    notifications,
    messages,
    reports,
    tickets
  };
}
