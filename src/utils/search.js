function normalize(value) {
  return String(value || "").toLowerCase().trim();
}

export function globalSearch(term, users, applicants) {
  const query = normalize(term);
  if (!query) return { users: [], applicants: [] };

  const usersMatch = users.filter((user) => {
    return normalize(user.fullName).includes(query) || normalize(user.email).includes(query);
  });

  const applicantsMatch = applicants.filter((applicant) => {
    return (
      normalize(applicant.fullName).includes(query) ||
      normalize(applicant.email).includes(query)
    );
  });

  return { users: usersMatch, applicants: applicantsMatch };
}

export function booleanResumeSearch(resumeText, query) {
  const source = normalize(resumeText);
  const expression = normalize(query);
  if (!expression) return true;

  const orGroups = expression.split(/\s+or\s+/i);
  return orGroups.some((group) => {
    const tokens = group.split(/\s+/).filter(Boolean);
    let expectNot = false;

    return tokens.every((token) => {
      if (token === "and") return true;
      if (token === "not") {
        expectNot = true;
        return true;
      }

      const present = source.includes(token.replace(/[()]/g, ""));
      if (expectNot) {
        expectNot = false;
        return !present;
      }
      return present;
    });
  });
}
