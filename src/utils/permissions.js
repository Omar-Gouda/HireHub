export const PERMISSIONS = {
  admin: [
    "jobs.create",
    "jobs.edit.all",
    "jobs.delete.all",
    "jobs.status.update",
    "resources.manage.all",
    "resources.offlimits.update",
    "users.manage",
    "reports.all",
    "tickets.view.all",
    "tickets.create",
    "tickets.assign",
    "tickets.manage.all",
    "contacts.all",
    "submissions.rate",
    "submissions.status.update"
  ],
  deputy: [
    "tickets.create",
    "tickets.view.assigned",
    "tickets.manage.assigned",
    "contacts.all",
    "jobs.view",
    "resources.view",
    "reports.create"
  ],
  client: [
    "jobs.create",
    "jobs.edit.organization",
    "jobs.status.update.organization",
    "resources.offlimits.update",
    "submissions.rate",
    "submissions.status.update.organization",
    "contacts.all"
  ],
  marketing_manager: [
    "submissions.qualify",
    "reports.create",
    "contacts.all",
    "resources.view",
    "jobs.view"
  ],
  resource_manager: [
    "resources.create",
    "resources.edit",
    "resources.upload.resume",
    "submissions.create",
    "submissions.shortlist.remove.own",
    "jobs.view",
    "reports.create",
    "contacts.all"
  ]
};

export function hasPermission(user, permission) {
  if (!user) return false;
  const rolePermissions = PERMISSIONS[user.role] || [];
  return rolePermissions.includes(permission);
}

export function canManageUsers(user) {
  return hasPermission(user, "users.manage");
}

export function canEditJob(user, job) {
  if (!user || !job) return false;
  if (hasPermission(user, "jobs.edit.all")) return true;
  if (hasPermission(user, "jobs.edit.organization")) {
    return Boolean(job.organization) && job.organization === user.organization;
  }
  return false;
}

export function canDeleteJob(user, job) {
  if (!user || !job) return false;
  if (hasPermission(user, "jobs.delete.all")) return true;
  if (hasPermission(user, "jobs.edit.organization")) {
    return Boolean(job.organization) && job.organization === user.organization;
  }
  return false;
}

export function canChangeJobStatus(user, job) {
  if (!user || !job) return false;
  if (hasPermission(user, "jobs.status.update")) return true;
  if (hasPermission(user, "jobs.status.update.organization")) {
    return Boolean(job.organization) && job.organization === user.organization;
  }
  return false;
}

export function canSetOffLimits(user) {
  return hasPermission(user, "resources.offlimits.update");
}
