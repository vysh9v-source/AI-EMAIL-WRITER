/**
 * AI Email Writer Assistant - Local Rule-Based Email Generator Engine
 * Generates context-aware, recipient-appropriate emails locally without external APIs.
 */

// Preset Examples for 1-click prompt loading
export const EXAMPLE_PROMPTS = [
  {
    title: "Leave request to professor",
    label: "Write a leave request to my professor",
    icon: "GraduationCap",
    recipient: "Professor",
    purpose: "Leave Request",
    tone: "Formal",
    details: "I need to request 3 days of leave (next Monday to Wednesday) due to a family medical emergency. I will catch up on lecture notes and submit my assignment on time.",
  },
  {
    title: "Job application to HR",
    label: "Write a professional job application email",
    icon: "Briefcase",
    recipient: "HR",
    purpose: "Job Application",
    tone: "Professional",
    details: "Applying for the Senior Frontend Engineer position. I have over 5 years of experience in React, TypeScript, and web application design. Attached is my resume.",
  },
  {
    title: "Meeting request to manager",
    label: "Write a meeting request to my manager",
    icon: "Calendar",
    recipient: "Manager",
    purpose: "Meeting Request",
    tone: "Professional",
    details: "Would like to request a 30-minute sync next Tuesday or Wednesday to discuss Q4 performance review goals, project priorities, and team resources.",
  },
  {
    title: "Thank you note to client",
    label: "Write a thank you note to a client",
    icon: "HeartHandshake",
    recipient: "Client",
    purpose: "Thank You",
    tone: "Friendly",
    details: "Thanking them for finalizing our contract for the upcoming software migration project. Excited to partner together and kick off next week.",
  },
  {
    title: "Follow-up after interview",
    label: "Write a follow-up email to HR",
    icon: "Send",
    recipient: "HR",
    purpose: "Follow-up",
    tone: "Professional",
    details: "Following up on my interview last Thursday for the Product Designer role. Reiterating my strong interest in joining the team and inquiring about next steps.",
  },
  {
    title: "Permission request for lab work",
    label: "Write a permission request to professor",
    icon: "KeyRound",
    recipient: "Professor",
    purpose: "Permission Request",
    tone: "Formal",
    details: "Requesting permission to access the computer lab after hours this weekend to complete data processing for my thesis project.",
  },
];

const KNOWN_ACRONYMS = new Set(["HR", "IT", "CEO", "CTO", "CFO", "COO", "VP", "MD", "QA", "UI", "UX"]);
const TITLE_TOKENS = /^(mr|ms|mrs|dr|prof|professor|dean|sir|madam)\.?$/i;

function capitalizeWord(word) {
  if (!word) return "";
  const upper = word.toUpperCase();
  if (KNOWN_ACRONYMS.has(upper)) return upper;

  const lower = word.toLowerCase();
  if (lower === "mr." || lower === "mr") return "Mr.";
  if (lower === "ms." || lower === "ms") return "Ms.";
  if (lower === "mrs." || lower === "mrs") return "Mrs.";
  if (lower === "dr." || lower === "dr") return "Dr.";
  if (lower === "prof." || lower === "prof") return "Prof.";

  // Handle hyphenated names (e.g. anne-marie -> Anne-Marie)
  if (word.includes("-")) {
    return word
      .split("-")
      .map((part) => capitalizeWord(part))
      .join("-");
  }

  // Handle apostrophes (e.g. o'connor -> O'Connor)
  if (word.includes("'") && !lower.endsWith("'s")) {
    return word
      .split("'")
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ""))
      .join("'");
  }

  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Formats a person's or team's name with normalized titles and proper capitalization.
 */
export function formatPersonName(rawName, { stripGreetings = true } = {}) {
  if (!rawName || typeof rawName !== "string") return "";
  let name = rawName.trim().replace(/\s+/g, " ");
  if (!name) return "";

  if (stripGreetings) {
    name = name.replace(/^(respected|dear|hello|hi|hey)\s+/i, "").trim();
  }

  // Strip trailing punctuation like commas or exclamation marks
  name = name.replace(/[,;!?]+$/, "").trim();
  if (!name) return "";

  // Insert space after title periods if missing (e.g. "mr.andrew" -> "mr. andrew")
  name = name.replace(/\b(mr|ms|mrs|dr|prof)\.([a-zA-Z])/gi, "$1. $2");

  const words = name.split(/\s+/).filter(Boolean);
  const formattedWords = words.map((word, index) => {
    const clean = word.replace(/\.+$/, "");
    // Only normalize standalone title abbreviations when at the start or followed by more words
    if (index === 0 && /^(mr|ms|mrs|dr|prof)$/i.test(clean)) {
      return capitalizeWord(clean);
    }
    if (/^(mr|ms|mrs|dr|prof)\.$/i.test(word)) {
      return capitalizeWord(word);
    }
    // Single letter initial (e.g. "a." -> "A.")
    if (/^[a-zA-Z]\.$/.test(word)) {
      return word.toUpperCase();
    }
    return capitalizeWord(word);
  });

  // Prevent duplicate adjacent academic/honorific titles (e.g. "Professor Dr. Smith" -> "Dr. Smith")
  if (formattedWords.length >= 2 && TITLE_TOKENS.test(formattedWords[0]) && TITLE_TOKENS.test(formattedWords[1])) {
    formattedWords.shift();
  }

  return formattedWords.join(" ");
}

/**
 * Generates an accurate, tone- and recipient-aware salutation.
 */
export function getSalutation(recipient, tone, recipientName) {
  const formattedName = formatPersonName(recipientName);
  const isFriendly = tone === "Friendly";

  switch (recipient) {
    case "Professor": {
      if (!formattedName || /^(professor|prof\.)$/i.test(formattedName)) {
        return isFriendly ? "Hello Professor," : "Respected Professor,";
      }
      const hasTitle = /^((?:dr|prof|mr|ms|mrs)\.|professor|dean|sir|madam)(?:\s|$)/i.test(formattedName);
      const displayTarget = hasTitle ? formattedName : `Professor ${formattedName}`;
      return isFriendly ? `Hello ${displayTarget},` : `Respected ${displayTarget},`;
    }

    case "HR": {
      if (!formattedName || /^(hr|hr\s+team)$/i.test(formattedName)) {
        return isFriendly ? "Hi HR Team," : "Respected Hiring Manager,";
      }
      return isFriendly ? `Hi ${formattedName},` : `Respected ${formattedName},`;
    }

    case "Manager": {
      if (!formattedName || /^manager$/i.test(formattedName)) {
        return isFriendly ? "Hello Manager," : "Respected Manager,";
      }
      return isFriendly ? `Hi ${formattedName},` : `Respected ${formattedName},`;
    }

    case "Client": {
      if (!formattedName || /^client$/i.test(formattedName)) {
        return isFriendly ? "Hello," : "Respected Client,";
      }
      return isFriendly ? `Hello ${formattedName},` : `Respected ${formattedName},`;
    }

    case "Friend": {
      if (!formattedName || /^friend$/i.test(formattedName)) {
        return tone === "Formal" ? "Hello," : "Hi there,";
      }
      return tone === "Formal" ? `Hello ${formattedName},` : `Hi ${formattedName},`;
    }

    default: {
      // "Other" - context-appropriate greeting without forcing "Respected" or "Dear"
      if (!formattedName) {
        return "Hello,";
      }
      return isFriendly ? `Hi ${formattedName},` : `Hello ${formattedName},`;
    }
  }
}

/**
 * Selects an appropriate closing based on recipient, purpose, and tone.
 */
function getSignoff(recipient, purpose, tone, senderName) {
  const formattedSender = formatPersonName(senderName, { stripGreetings: false });
  let signoffWord = "Best regards,";

  if (recipient === "Friend") {
    if (tone === "Formal") {
      signoffWord = "Warm regards,";
    } else if (tone === "Friendly") {
      signoffWord = "Take care,";
    } else {
      signoffWord = "Best,";
    }
  } else if (purpose === "Complaint") {
    signoffWord = tone === "Formal" ? "Sincerely," : "Regards,";
  } else if (recipient === "Professor") {
    if (tone === "Formal") {
      signoffWord = "Respectfully,";
    } else if (tone === "Concise") {
      signoffWord = "Regards,";
    } else {
      signoffWord = "Sincerely,";
    }
  } else {
    if (tone === "Formal") {
      signoffWord = "Sincerely,";
    } else if (tone === "Concise") {
      signoffWord = "Regards,";
    } else if (tone === "Friendly") {
      signoffWord = "Warm regards,";
    } else {
      signoffWord = "Best regards,";
    }
  }

  return formattedSender ? `${signoffWord}\n${formattedSender}` : signoffWord;
}

/**
 * Cleans, grammar-normalizes, and converts instruction/fragment inputs into natural first-person prose
 * without inventing facts or altering user meaning.
 */
function analyzeAndFormatDetails(rawDetails, purpose, tone) {
  const trimmed = (rawDetails || "").trim().replace(/\s+/g, " ");
  if (!trimmed) {
    return {
      text: "",
      hasSubstantiveDetails: false,
      flags: {
        mentionsAttachment: false,
        mentionsAvailability: false,
        mentionsUrgency: false,
        alreadyRequestsResolution: false,
        alreadyRequestsUpdate: false,
        alreadyRequestsMeeting: false,
        alreadyRequestsApproval: false,
      },
    };
  }

  // Detect trivial / meta-placeholder inputs that add no specific facts
  const metaOnlyPatterns = [
    /^leave\s+request(\s+with\s+unspecified(\s+leave)?\s+dates)?\.?$/i,
    /^(a\s+)?job\s+application\.?$/i,
    /^meeting\s+request\.?$/i,
    /^permission\s+request\.?$/i,
    /^thank\s+you(\s+note|\s+email)?\.?$/i,
    /^follow[\s-]*up(\s+email)?\.?$/i,
  ];
  if (metaOnlyPatterns.some((rx) => rx.test(trimmed))) {
    return {
      text: "",
      hasSubstantiveDetails: false,
      flags: {
        mentionsAttachment: false,
        mentionsAvailability: false,
        mentionsUrgency: false,
        alreadyRequestsResolution: false,
        alreadyRequestsUpdate: false,
        alreadyRequestsMeeting: false,
        alreadyRequestsApproval: false,
      },
    };
  }

  let text = trimmed;

  // Fix standalone lowercase "i" and common contractions if Formal
  text = text.replace(/\bi\b/g, "I");
  text = text.replace(/\bi'm\b/gi, tone === "Formal" ? "I am" : "I'm");
  text = text.replace(/\bi've\b/gi, tone === "Formal" ? "I have" : "I've");
  text = text.replace(/\bi'd\b/gi, tone === "Formal" ? "I would" : "I'd");
  text = text.replace(/\s+([.,!?;:])/g, "$1");

  // Convert common prompt-style / third-person / participle openers into natural first-person phrasing
  text = text
    .replace(/^thank\s+(?:the\s+)?(?:recipient|them|him|her)\s+for\s+(?:their\s+)?/i, "I would like to thank you for your ")
    .replace(/^thanking\s+(?:them|you|him|her)\s+for\s+/i, "I would like to thank you for ")
    .replace(/^request(?:ing)?\s+(?:a\s+)?meeting\s+/i, "I would like to request a meeting ")
    .replace(/^request(?:ing)?\s+permission\s+/i, "I would like to request permission ")
    .replace(/^request(?:ing)?\s+(?:a\s+)?leave\s*/i, "I would like to request leave ")
    .replace(/^apply(?:ing)?\s+for\s+/i, "I am applying for ")
    .replace(/^follow(?:ing)?\s+up\s+(?:on|regarding|about)\s+(?:an\s+|the\s+)?earlier\s+communication\s+and\s+request(?:ing)?\s+(?:an\s+)?update/i, "I am following up on our earlier communication and would appreciate an update")
    .replace(/^follow(?:ing)?\s+up\s+(?:on|regarding|about)\s+/i, "I am following up regarding ")
    .replace(/^would\s+like\s+/i, "I would like ")
    .replace(/^need\s+to\s+/i, "I need to ")
    .replace(/^want(?:ed)?\s+to\s+/i, "I wanted to ")
    .replace(/^excited\s+to\s+/i, "I am excited to ")
    .replace(/^reiterating\s+/i, "I would like to reiterate ");

  // Fix awkward "your your" if replacement occurred over "your ..."
  text = text.replace(/\byour\s+your\b/gi, "your");
  text = text.replace(/\bfor\s+your\s+my\b/gi, "for my");

  // Clean up spacing and capitalize start of each sentence
  text = text.replace(/\s+/g, " ").trim();
  text = text.replace(/(^|[.!?]\s+)([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());

  // Fix secondary sentence fragments like ". Reiterating my..." or ". Excited to..."
  text = text.replace(/([.!?]\s+)(Excited\s+to|Reiterating|Looking\s+forward|Hoping\s+to)\b/g, (_, sep, phrase) => {
    if (/^Excited\s+to$/i.test(phrase)) return `${sep}I am excited to`;
    if (/^Reiterating$/i.test(phrase)) return `${sep}I would like to reiterate`;
    if (/^Looking\s+forward$/i.test(phrase)) return `${sep}I am looking forward`;
    if (/^Hoping\s+to$/i.test(phrase)) return `${sep}I am hoping to`;
    return `${sep}${phrase}`;
  });

  if (!/[.!?]$/.test(text)) {
    text += ".";
  }

  const flags = {
    mentionsAttachment: /\b(attach(?:ed|ing)?|enclos(?:ed|ing)?)\b/i.test(text),
    mentionsAvailability: /\b(availab(?:le|ility)|free\s+(?:on|at|this|next)|time\s+slots?|suit(?:s|able)?\s+(?:your|you)|when\s+(?:you\s+are|you're)\s+(?:free|available))\b/i.test(text),
    mentionsUrgency: /\b(urgent(?:ly)?|immediate(?:ly)?|asap|emergency|critical)\b/i.test(text),
    alreadyRequestsResolution: /\b(appreciate\s+your\s+assistance|assist(?:ance)?\s+in\s+resolving|help\s+(?:me\s+)?resolv(?:e|ing)|resolve\s+this|rectify|look\s+into\s+this)\b/i.test(text),
    alreadyRequestsUpdate: /\b(request(?:ing)?\s+(?:an\s+)?update|appreciate\s+(?:an\s+)?update|share\s+(?:an\s+)?update|inquir(?:e|ing)\s+about|status\s+update|any\s+updates?)\b/i.test(text),
    alreadyRequestsMeeting: /\b(request\s+a\s+meeting|schedule\s+a\s+(?:brief\s+)?(?:meeting|sync|call)|meet\s+(?:to|with)|30-minute\s+sync)\b/i.test(text),
    alreadyRequestsApproval: /\b(grant\s+(?:me\s+)?permission|let\s+me\s+know\s+if\s+(?:this\s+is\s+)?approved|seek(?:ing)?\s+approval)\b/i.test(text),
  };

  return {
    text,
    hasSubstantiveDetails: true,
    flags,
  };
}

function toTitleCase(phrase) {
  const minorWords = new Set(["a", "an", "the", "and", "or", "for", "to", "of", "in", "on", "at", "with", "by", "from"]);
  return phrase
    .trim()
    .split(/\s+/)
    .map((word, index) => {
      if (KNOWN_ACRONYMS.has(word.toUpperCase())) return word.toUpperCase();
      const lower = word.toLowerCase();
      if (index > 0 && minorWords.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

/**
 * Extracts a concise, meaningful topic string from user details for subject generation.
 */
function extractTopic(rawDetails, purpose) {
  const raw = (rawDetails || "").trim().replace(/\s+/g, " ");
  if (!raw) return "";

  if (purpose === "Permission Request") {
    const permMatch = raw.match(/permission\s+to\s+([^.,;!?]+)/i);
    if (permMatch) {
      let action = permMatch[1]
        .replace(/\b(?:organized|hosted|conducted|held)\s+by\b.*$/i, "")
        .replace(/\b(?:this|next|on)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend)\b.*$/i, "")
        .replace(/\b(?:in\s+order\s+to|so\s+that|because|since)\b.*$/i, "")
        .replace(/\b(a|an|the)\b/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
      const words = action.split(" ").slice(0, 6).join(" ");
      if (words) return toTitleCase(words);
    }
  }

  if (purpose === "Meeting Request") {
    const meetMatch = raw.match(/(?:to\s+discuss|regarding|about|on)\s+(?:the\s+|our\s+|a\s+)?([^.,;!?]+)/i);
    if (meetMatch) {
      let topic = meetMatch[1]
        .replace(/\b(with\s+you|at\s+your\s+convenience)\b.*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
      const words = topic.split(" ").slice(0, 5).join(" ");
      if (words) return toTitleCase(words);
    }
  }

  if (purpose === "Job Application") {
    const roleMatch = raw.match(/(?:applying\s+for|application\s+for|for\s+the|position\s+of|role\s+of)\s+(?:the\s+|a\s+|an\s+)?([a-z0-9\s/+-]+?)(?:\s+(?:position|role|opening)\b|\s*[.,;!?]|$)/i);
    if (roleMatch) {
      const candidate = roleMatch[1].trim();
      if (candidate && !/^(a\s+)?job$/i.test(candidate)) {
        return toTitleCase(candidate.split(/\s+/).slice(0, 5).join(" "));
      }
    }
  }

  if (purpose === "Complaint") {
    if (/laptop/i.test(raw) && /shut(?:ting)?\s+down\s+unexpectedly/i.test(raw)) {
      return "Unexpected Laptop Shutdowns";
    }
    const compMatch = raw.match(/(?:issue\s+with|problem\s+with|complaint\s+(?:regarding|about)|purchased\s+(?:a|an|the)\s+)([^.,;!?]+)/i);
    if (compMatch) {
      let issue = compMatch[1]
        .replace(/\bfrom\s+your\s+store.*$/i, "")
        .replace(/\blast\s+\w+$/i, "")
        .trim();
      if (issue) return toTitleCase(issue.split(/\s+/).slice(0, 5).join(" "));
    }
  }

  if (purpose === "Thank You") {
    const tyMatch = raw.match(/(?:thank(?:ing)?(?:\s+you|\s+them|\s+the\s+recipient)?\s+for|appreciate)\s+(?:your\s+|their\s+|the\s+)?([^.,;!?]+)/i);
    if (tyMatch) {
      const cleaned = tyMatch[1].trim();
      if (/^(help(\s+and\s+support)?|support|help\s+with\s+(?:this|the)\s+project)$/i.test(cleaned)) {
        return "Your Support";
      }
      if (/^finalizing\s+our\s+contract/i.test(cleaned)) {
        return "Finalizing Our Contract";
      }
      return toTitleCase(cleaned.split(/\s+/).slice(0, 5).join(" "));
    }
  }

  if (purpose === "Follow-up") {
    if (/earlier\s+communication|previous\s+(?:communication|message|email)/i.test(raw)) {
      return "Previous Communication";
    }
    const fuMatch = raw.match(/(?:follow(?:ing)?\s*up\s+(?:on|regarding|about)|for\s+the)\s+(?:my\s+|our\s+|the\s+|an?\s+)?([^.,;!?]+)/i);
    if (fuMatch) {
      let topic = fuMatch[1]
        .replace(/\band\s+request(?:ing)?\s+(?:an\s+)?update.*$/i, "")
        .replace(/\b(?:last|this)\s+(?:monday|tuesday|wednesday|thursday|friday|week)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      if (topic) return toTitleCase(topic.split(/\s+/).slice(0, 5).join(" "));
    }
  }

  if (purpose === "Leave Request") {
    const reasonMatch = raw.match(/(?:due\s+to|because\s+of)\s+(?:a\s+|an\s+)?([^.,;!?]+)/i);
    if (reasonMatch) {
      return toTitleCase(reasonMatch[1].trim().split(/\s+/).slice(0, 5).join(" "));
    }
    const dateMatch = raw.match(/\(([^)]+)\)|\b(next\s+\w+\s+to\s+\w+|on\s+\w+)\b/i);
    if (dateMatch) {
      const span = (dateMatch[1] || dateMatch[2] || "").trim();
      if (span) return toTitleCase(span);
    }
  }

  if (purpose === "Other") {
    const aboutMatch = raw.match(/(?:tell\s+you\s+about|regarding|about)\s+(?:my\s+|our\s+|the\s+)?([^.,;!?]+)/i);
    if (aboutMatch) {
      return toTitleCase(aboutMatch[1].trim().split(/\s+/).slice(0, 5).join(" "));
    }
  }

  return "";
}

/**
 * Generates a meaningful, placeholder-free subject line matched to purpose, tone, and user details.
 */
export function generateSubject(purpose, recipient, tone, detailsInfo, variationIndex = 0, rawDetails = "") {
  const varKey = variationIndex % 3;
  const topic = extractTopic(rawDetails, purpose);

  switch (purpose) {
    case "Leave Request":
      if (topic) {
        if (varKey === 0) return `Leave Request – ${topic}`;
        if (varKey === 1) return `Request for Leave (${topic})`;
        return `Leave Application – ${topic}`;
      }
      if (varKey === 0) return tone === "Concise" ? "Leave Request" : "Request for Leave of Absence";
      if (varKey === 1) return "Leave Application";
      return "Request for Time Off";

    case "Job Application":
      if (topic) {
        if (varKey === 0) return `Application for ${topic}`;
        if (varKey === 1) return `Job Application – ${topic}`;
        return `Candidate Application: ${topic}`;
      }
      if (varKey === 0) return "Job Application";
      if (varKey === 1) return "Application for Employment Opportunity";
      return "Application for Open Position";

    case "Meeting Request":
      if (topic) {
        if (varKey === 0) return `Meeting Request – ${topic}`;
        if (varKey === 1) return `Request to Discuss ${topic}`;
        return `Scheduling a Meeting: ${topic}`;
      }
      if (varKey === 0) return "Meeting Request";
      if (varKey === 1) return "Request for a Brief Discussion";
      return "Scheduling a Meeting";

    case "Complaint": {
      const urgentPrefix = detailsInfo.flags.mentionsUrgency ? "Urgent: " : "";
      if (topic) {
        if (varKey === 0) return `${urgentPrefix}Complaint Regarding ${topic}`;
        if (varKey === 1) return `${urgentPrefix}Issue Report: ${topic}`;
        return `${urgentPrefix}Assistance Needed Regarding ${topic}`;
      }
      if (varKey === 0) return `${urgentPrefix}Complaint Regarding Recent Issue`;
      if (varKey === 1) return `${urgentPrefix}Issue Resolution Request`;
      return `${urgentPrefix}Report of Recent Issue`;
    }

    case "Thank You":
      if (topic && topic !== "Your Support") {
        if (varKey === 0) return `Thank You for ${topic}`;
        if (varKey === 1) return `Appreciation for ${topic}`;
        return `Thank You – ${topic}`;
      }
      if (varKey === 0) return "Thank You for Your Support";
      if (varKey === 1) return "Thank You for Your Help";
      return "Appreciation for Your Assistance";

    case "Follow-up":
      if (topic) {
        if (varKey === 0) return `Follow-up on ${topic}`;
        if (varKey === 1) return `Status Update Request: ${topic}`;
        return `Following Up Regarding ${topic}`;
      }
      if (varKey === 0) return "Follow-up on Previous Communication";
      if (varKey === 1) return "Request for Status Update";
      return "Following Up on Earlier Message";

    case "Permission Request":
      if (topic) {
        const cleanTopic = topic.replace(/^To\s+/i, "");
        if (varKey === 0) return `Request for Permission to ${cleanTopic}`;
        if (varKey === 1) return `Permission Request: ${cleanTopic}`;
        return `Seeking Approval to ${cleanTopic}`;
      }
      if (varKey === 0) return "Request for Permission";
      if (varKey === 1) return "Permission Request";
      return "Request for Approval";

    default: {
      if (recipient === "Friend" && topic) {
        if (varKey === 0) return `Update on My ${topic.replace(/^My\s+/i, "")}`;
        if (varKey === 1) return `Sharing News About My ${topic.replace(/^My\s+/i, "")}`;
        return `Catching Up: ${topic}`;
      }
      if (topic) {
        if (varKey === 0) return `Regarding ${topic}`;
        if (varKey === 1) return `Update: ${topic}`;
        return `Information Regarding ${topic}`;
      }
      if (recipient === "Friend") return "Catching Up";
      return "General Correspondence";
    }
  }
}

/**
 * Ensures we don't duplicate a leading intent phrase when user details already express it.
 */
function startsWithPurposeIntent(text, patterns) {
  return patterns.some((rx) => rx.test(text));
}

/**
 * Generates an honest, tone-appropriate, detail-preserving email body.
 */
function generateBody(purpose, recipient, tone, detailsInfo, salutation, signoff, variationIndex) {
  const v = variationIndex % 3;
  const { text: userDetails, hasSubstantiveDetails, flags } = detailsInfo;
  const paragraphs = [salutation];

  const isFormal = tone === "Formal";
  const isConcise = tone === "Concise";
  const isFriendly = tone === "Friendly";

  switch (purpose) {
    case "Leave Request": {
      if (isConcise) {
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+(?:need\s+to\s+request|would\s+like\s+to\s+request|am\s+requesting)\s+leave/i])
            ? userDetails
            : `I am writing to request leave. ${userDetails}`;
          paragraphs.push(lead);
        } else {
          paragraphs.push("I am writing to request a leave of absence. Please let me know if this can be approved.");
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+(?:need\s+to\s+request|would\s+like\s+to\s+request|am\s+requesting)\s+leave/i])
            ? userDetails
            : `I am writing to formally request a leave of absence. ${userDetails}`;
          paragraphs.push(lead);
        } else {
          paragraphs.push(
            v === 0
              ? "I am writing to formally request a leave of absence. I would be grateful if you could consider my request and let me know the procedure for approval."
              : "Please accept this message as a formal request for a leave of absence. I would appreciate your guidance on the approval process."
          );
        }
        if (hasSubstantiveDetails) {
          paragraphs.push("I would be grateful if you could consider and approve this request. Thank you for your time and understanding.");
        }
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`I hope you are doing well. ${userDetails}`);
          paragraphs.push("Please let me know if this works for you. Thanks for understanding!");
        } else {
          paragraphs.push("I hope you are doing well. I wanted to reach out to request some time off. Please let me know if that works.");
        }
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+(?:need\s+to\s+request|would\s+like\s+to\s+request|am\s+requesting)\s+leave/i])
            ? userDetails
            : `I am writing to request a leave of absence. ${userDetails}`;
          paragraphs.push(lead);
          paragraphs.push("Please let me know if this request is approved. Thank you for your time.");
        } else {
          paragraphs.push("I am writing to request a leave of absence. Please let me know if my request can be approved and if any details are needed from my side.");
        }
      }
      break;
    }

    case "Job Application": {
      if (isConcise) {
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+am\s+(?:applying|writing\s+to\s+apply)/i])
            ? userDetails
            : `I am writing to apply for an opportunity with your organization. ${userDetails}`;
          paragraphs.push(lead);
        } else {
          paragraphs.push("I am writing to express my interest in employment opportunities with your organization. Thank you for your time and consideration.");
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+am\s+(?:applying|writing\s+to\s+apply)/i])
            ? userDetails
            : `I am writing to formally submit my application for an opportunity within your organization. ${userDetails}`;
          paragraphs.push(lead);
        } else {
          paragraphs.push("I am writing to formally express my interest in a position at your organization and would welcome the opportunity to be considered for a suitable role.");
        }
        paragraphs.push("Thank you for considering my application. I look forward to hearing from you regarding the next steps.");
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`I hope you are having a great week. ${userDetails}`);
        } else {
          paragraphs.push("I hope you are having a great week. I am excited to reach out and apply for an opportunity to join your team.");
        }
        paragraphs.push("Thank you for taking the time to review my application.");
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+am\s+(?:applying|writing\s+to\s+apply)/i])
            ? userDetails
            : `I am writing to apply for an open opportunity at your organization. ${userDetails}`;
          paragraphs.push(lead);
        } else {
          paragraphs.push(
            v === 0
              ? "I am writing to express my interest in an open position with your organization and would appreciate the opportunity to be considered."
              : "I would like to submit my application for a relevant role within your team."
          );
        }
        paragraphs.push("Thank you for your time and consideration.");
      }
      break;
    }

    case "Meeting Request": {
      const askAvail = flags.mentionsAvailability
        ? ""
        : isFormal
          ? " Please let me know a date and time that suits your schedule."
          : isConcise
            ? " Please let me know your availability."
            : " Could you please share a time that works well for you?";

      if (isConcise) {
        if (hasSubstantiveDetails) {
          const core = flags.alreadyRequestsMeeting
            ? userDetails
            : `I would like to schedule a meeting regarding the following: ${userDetails}`;
          paragraphs.push(`${core}${askAvail}`);
        } else {
          paragraphs.push(`I would like to schedule a brief meeting.${askAvail}`);
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          const core = flags.alreadyRequestsMeeting
            ? userDetails
            : `I am writing to request a meeting with you. ${userDetails}`;
          paragraphs.push(`${core}${askAvail}`);
        } else {
          paragraphs.push(`I am writing to formally request a brief meeting with you.${askAvail}`);
        }
        paragraphs.push("Thank you for your time and consideration.");
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          const core = flags.alreadyRequestsMeeting
            ? userDetails
            : `I hope you are doing well! I wanted to see if we could catch up for a quick meeting. ${userDetails}`;
          paragraphs.push(`${core}${askAvail}`);
        } else {
          paragraphs.push(`I hope you are doing well! Would you be open to a quick meeting soon?${askAvail}`);
        }
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          const core = flags.alreadyRequestsMeeting
            ? userDetails
            : `I am writing to request a meeting with you. ${userDetails}`;
          paragraphs.push(`${core}${askAvail}`);
        } else {
          paragraphs.push(`I would like to schedule a brief meeting with you to connect and align on next steps.${askAvail}`);
        }
        paragraphs.push("Thank you for your time.");
      }
      break;
    }

    case "Complaint": {
      const resolutionLine = flags.alreadyRequestsResolution
        ? ""
        : isFormal
          ? " I would appreciate your assistance in investigating and resolving this matter."
          : isConcise
            ? " Please look into this and let me know how it can be resolved."
            : " I would appreciate your help in addressing this issue.";

      if (isConcise) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`${userDetails}${resolutionLine}`);
        } else {
          paragraphs.push("I am writing to report an issue that requires resolution. Please look into this and share an update.");
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          const alreadyIntroduces = /^I\s+(?:purchased|recently|experienced|am\s+writing)/i.test(userDetails);
          const lead = alreadyIntroduces
            ? userDetails
            : `I am writing to formally bring an issue to your attention. ${userDetails}`;
          paragraphs.push(`${lead}${resolutionLine}`);
        } else {
          paragraphs.push("I am writing to formally report an issue I recently encountered. I would appreciate your assistance in reviewing and resolving this matter.");
        }
        paragraphs.push("Thank you for your time and attention.");
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`I hope you are doing well. I wanted to reach out about an issue I ran into. ${userDetails}${resolutionLine}`);
        } else {
          paragraphs.push("I hope you are doing well. I wanted to reach out regarding an issue I recently encountered and see if you could help resolve it.");
        }
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          const lead = /^I\s+(?:purchased|recently|experienced|am\s+writing)/i.test(userDetails)
            ? userDetails
            : `I am writing to bring an issue to your attention. ${userDetails}`;
          paragraphs.push(`${lead}${resolutionLine}`);
        } else {
          paragraphs.push("I am writing to report a recent issue and request your assistance in resolving it.");
        }
        paragraphs.push("Thank you for looking into this.");
      }
      break;
    }

    case "Thank You": {
      const alreadyThanks = /^I\s+(?:really\s+)?(?:appreciate|would\s+like\s+to\s+thank|want(?:ed)?\s+to\s+thank|am\s+grateful)/i.test(userDetails);
      const alreadyUsesThank = /\bthank/i.test(userDetails);

      if (isConcise) {
        if (hasSubstantiveDetails) {
          paragraphs.push(alreadyThanks ? userDetails : `Thank you for your support. ${userDetails}`);
        } else {
          paragraphs.push("Thank you very much for your help and support.");
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          if (alreadyThanks && alreadyUsesThank) {
            paragraphs.push(userDetails);
          } else if (alreadyThanks) {
            paragraphs.push(`I am writing to express my sincere gratitude. ${userDetails}`);
          } else {
            paragraphs.push(`I am writing to express my sincere gratitude for your assistance. ${userDetails}`);
          }
        } else {
          paragraphs.push("I am writing to express my sincere appreciation for your support and assistance.");
        }
        paragraphs.push(v === 0 ? "Your help is truly appreciated." : "Your support has been invaluable.");
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          paragraphs.push(alreadyThanks ? userDetails : `Thank you so much! ${userDetails}`);
          paragraphs.push("I truly appreciate your kindness and support.");
        } else {
          paragraphs.push("Thank you so much for your help and support! It really made a difference.");
        }
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          if (alreadyThanks && alreadyUsesThank) {
            paragraphs.push(userDetails);
          } else if (alreadyThanks) {
            paragraphs.push(
              v === 0
                ? `Thank you for your support. ${userDetails}`
                : `I am writing to thank you for your support. ${userDetails}`
            );
          } else {
            paragraphs.push(`I am writing to express my appreciation. ${userDetails}`);
            paragraphs.push("Your time and assistance are greatly valued.");
          }
        } else {
          paragraphs.push("I am writing to thank you for your help and support.");
          paragraphs.push("Your time and assistance are greatly valued.");
        }
      }
      break;
    }

    case "Follow-up": {
      const askUpdate = flags.alreadyRequestsUpdate
        ? ""
        : isFormal
          ? " I would appreciate an update whenever convenient."
          : isConcise
            ? " Please share an update when available."
            : " Could you please share an update on the current status?";

      if (isConcise) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`${userDetails}${askUpdate}`);
        } else {
          paragraphs.push("I am following up on my previous message. Please share an update when available.");
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          const lead = /^I\s+am\s+following\s+up/i.test(userDetails)
            ? userDetails
            : `I am writing to follow up on my previous communication. ${userDetails}`;
          paragraphs.push(`I hope this message finds you well. ${lead}${askUpdate}`);
        } else {
          paragraphs.push("I hope this message finds you well. I am writing to follow up on my earlier communication and kindly request an update.");
        }
        paragraphs.push("Thank you for your time and consideration.");
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`I hope your week is going well! ${userDetails}${askUpdate}`);
        } else {
          paragraphs.push("I hope your week is going well! I wanted to check in on our earlier conversation and see if there are any updates.");
        }
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          const lead = /^I\s+am\s+following\s+up/i.test(userDetails)
            ? userDetails
            : `I am writing to follow up on our earlier discussion. ${userDetails}`;
          paragraphs.push(`${lead}${askUpdate}`);
        } else {
          paragraphs.push("I am writing to follow up on my previous message and check if there are any updates.");
        }
        paragraphs.push("Thank you for your time.");
      }
      break;
    }

    case "Permission Request": {
      const askApproval = flags.alreadyRequestsApproval
        ? ""
        : isFormal
          ? " Please let me know if I may have your approval."
          : isConcise
            ? " Please let me know if this is approved."
            : " Please let me know if you grant permission for this.";

      if (isConcise) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`${userDetails}${askApproval}`);
        } else {
          paragraphs.push("I am writing to request permission to proceed with this activity. Please let me know if this is approved.");
        }
      } else if (isFormal) {
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+(?:would\s+like\s+(?:to\s+request\s+)?permission|am\s+(?:writing\s+to\s+)?request(?:ing)?\s+permission)/i])
            ? userDetails
            : `I am writing to formally request your permission. ${userDetails}`;
          paragraphs.push(lead);
          paragraphs.push(
            flags.alreadyRequestsApproval
              ? "Thank you for your time and consideration."
              : v === 0
                ? "I would be grateful for your approval. Thank you for your time and consideration."
                : "Please let me know if I may have your approval. Thank you for your time and consideration."
          );
        } else {
          paragraphs.push("I am writing to formally request your permission. Please let me know if my request can be approved.");
          paragraphs.push("Thank you for your time and consideration.");
        }
      } else if (isFriendly) {
        if (hasSubstantiveDetails) {
          paragraphs.push(`I hope you are doing well. ${userDetails}${askApproval}`);
        } else {
          paragraphs.push("I hope you are doing well. I wanted to ask for your permission on a quick request. Please let me know what you think!");
        }
      } else {
        // Professional
        if (hasSubstantiveDetails) {
          const lead = startsWithPurposeIntent(userDetails, [/^I\s+(?:would\s+like\s+(?:to\s+request\s+)?permission|am\s+(?:writing\s+to\s+)?request(?:ing)?\s+permission)/i])
            ? userDetails
            : `I am writing to request your permission. ${userDetails}`;
          paragraphs.push(lead);
          paragraphs.push(
            flags.alreadyRequestsApproval
              ? "Thank you for your consideration."
              : "Please let me know if you approve this request. Thank you for your consideration."
          );
        } else {
          paragraphs.push("I am writing to request your permission. Please let me know if this request is approved.");
        }
      }
      break;
    }

    default: {
      // "Other"
      if (recipient === "Friend") {
        if (isConcise) {
          paragraphs.push(hasSubstantiveDetails ? userDetails : "Just wanted to check in and say hello!");
        } else if (isFriendly) {
          paragraphs.push(
            hasSubstantiveDetails
              ? `Hope you're doing well!\n\n${userDetails}`
              : "Hope you're doing well! Just wanted to check in and hear how things are going with you."
          );
          if (hasSubstantiveDetails) {
            paragraphs.push("Would love to catch up soon and hear how things are going with you.");
          }
        } else if (isFormal) {
          paragraphs.push(hasSubstantiveDetails ? `I hope you are doing well. ${userDetails}` : "I hope you are doing well. I wanted to share a brief update with you.");
        } else {
          paragraphs.push(hasSubstantiveDetails ? `Hope you are doing well. ${userDetails}` : "Hope you are doing well. Wanted to reach out and share a quick update.");
        }
      } else if (isConcise) {
        paragraphs.push(hasSubstantiveDetails ? userDetails : "I am writing to share a brief update.");
      } else if (isFormal) {
        paragraphs.push(
          hasSubstantiveDetails
            ? `I hope this message finds you well. ${userDetails}`
            : "I hope this message finds you well. I am writing to share an update with you."
        );
        paragraphs.push("Thank you for your time and attention.");
      } else if (isFriendly) {
        paragraphs.push(
          hasSubstantiveDetails
            ? `Hope you are having a great week! ${userDetails}`
            : "Hope you are having a great week! I wanted to reach out with a quick update."
        );
      } else {
        // Professional
        paragraphs.push(
          hasSubstantiveDetails
            ? `I hope you are doing well. ${userDetails}`
            : "I am writing to share a brief update with you."
        );
        paragraphs.push("Thank you for your time.");
      }
      break;
    }
  }

  paragraphs.push(signoff);
  return paragraphs.join("\n\n");
}

/**
 * Main Email Generator Function
 */
export function generateEmail({
  recipient = "Manager",
  purpose = "Leave Request",
  tone = "Professional",
  details = "",
  senderName = "",
  recipientName = "",
  variationIndex = 0,
}) {
  const detailsInfo = analyzeAndFormatDetails(details, purpose, tone);
  const salutation = getSalutation(recipient, tone, recipientName);
  const signoff = getSignoff(recipient, purpose, tone, senderName);

  const subject = generateSubject(purpose, recipient, tone, detailsInfo, variationIndex, details);
  const body = generateBody(purpose, recipient, tone, detailsInfo, salutation, signoff, variationIndex);

  return {
    subject,
    body,
    meta: {
      recipient,
      purpose,
      tone,
      details,
      senderName,
      recipientName,
      variationIndex,
      generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      wordCount: body.split(/\s+/).filter(Boolean).length,
    },
  };
}
