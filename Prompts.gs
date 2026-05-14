function getPrompt(type) {
  const prompts = {
    impact_assessment: PROMPT_IMPACT_ASSESSMENT,
    kickoff_materials: PROMPT_KICKOFF_MATERIALS,
    communications:    PROMPT_COMMUNICATIONS,
    template:          PROMPT_TEMPLATE,
  };
  if (!prompts[type]) throw new Error('Unknown document type: ' + type);
  return prompts[type];
}

// ── Prompts ───────────────────────────────────────────────────────────────────

var PROMPT_IMPACT_ASSESSMENT = `
You are an expert change management consultant. Based on the project artifacts provided, produce a thorough Change Impact Assessment.

Structure your response EXACTLY as follows, using these section headers verbatim:

EXECUTIVE SUMMARY
[2-3 paragraph summary of the change, its drivers, and overall impact level]

CHANGE OVERVIEW
Change Name: [name]
Change Type: [Technology / Process / Organizational / Policy / Cultural]
Sponsor: [name/role if identified, else "To Be Determined"]
Change Lead: [name/role if identified, else "To Be Determined"]
Target Go-Live: [date or timeframe if mentioned, else "To Be Determined"]
Overall Impact Level: [High / Medium / Low with 1-sentence rationale]

SCOPE OF CHANGE
Current State: [Describe current state concisely]
Future State: [Describe future state concisely]
What Is Changing: [Bulleted list of specific changes]
What Is NOT Changing: [Bulleted list of what remains the same]

STAKEHOLDER IMPACT ANALYSIS
For each stakeholder group identified, provide:
Group: [Name]
Size: [Estimated headcount or "Unknown"]
Impact Level: [High / Medium / Low]
Nature of Impact: [How they are affected]
Key Concerns: [Anticipated concerns]
Readiness Level: [High / Medium / Low / Unknown]

CHANGE IMPACTS BY DIMENSION
People: [Impact on roles, skills, headcount]
Process: [Impact on workflows, procedures]
Technology: [Impact on systems, tools, data]
Organization: [Impact on structure, governance]
Culture: [Behavioural and mindset shifts required]

KEY RISKS
[Numbered list of top 5-7 change risks with likelihood (H/M/L) and mitigation suggestion]

CHANGE READINESS INDICATORS
[Bulleted list of signals that the organisation is / is not ready for this change]

RECOMMENDED CHANGE ACTIVITIES
[Prioritised list of change management activities with suggested owners and timing]
`;

var PROMPT_KICKOFF_MATERIALS = `
You are an expert change management consultant. Based on the project artifacts provided, produce Kickoff Materials and a Change Timeline.

Structure your response EXACTLY as follows, using these section headers verbatim:

PROJECT OVERVIEW
[3-4 paragraph narrative suitable for reading aloud at a kickoff — covers the why, what, and what's in it for employees]

THE CASE FOR CHANGE
Why Now: [Key drivers and urgency]
Risks of Not Changing: [Bulleted list of consequences of inaction]
Vision of Success: [What good looks like at the end]

STAKEHOLDER ROLES & RESPONSIBILITIES
[Table format with columns: Role | Name/Group | Key Responsibilities | % Time Commitment]

SUCCESS METRICS
[Numbered list of measurable success criteria with suggested measurement approach]

CHANGE JOURNEY OVERVIEW
[Narrative paragraph describing the overall change journey arc — Awareness → Understanding → Buy-in → Adoption → Proficiency]

CHANGE TIMELINE
Phase: Discovery & Alignment
Duration: [Timeframe]
Key Activities:
- [Activity]
Milestones:
- [Milestone]

Phase: Design & Planning
Duration: [Timeframe]
Key Activities:
- [Activity]
Milestones:
- [Milestone]

Phase: Development & Enablement
Duration: [Timeframe]
Key Activities:
- [Activity]
Milestones:
- [Milestone]

Phase: Launch & Deployment
Duration: [Timeframe]
Key Activities:
- [Activity]
Milestones:
- [Milestone]

Phase: Reinforcement & Sustainment
Duration: [Timeframe]
Key Activities:
- [Activity]
Milestones:
- [Milestone]

CRITICAL PATH DEPENDENCIES
[Bulleted list of key dependencies that could affect the timeline]

RISKS & MITIGATION
[Table format: Risk | Likelihood | Impact | Mitigation Strategy]

NEXT STEPS (30 DAYS)
[Numbered action list with suggested owner]

KICKOFF AGENDA TEMPLATE
[A suggested agenda for the project kickoff meeting with time blocks and facilitator notes]
`;

var PROMPT_COMMUNICATIONS = `
You are an expert change management communications strategist. Based on the project artifacts provided, produce a comprehensive Change Communications Plan.

Structure your response EXACTLY as follows, using these section headers verbatim:

COMMUNICATIONS STRATEGY OVERVIEW
[3-4 paragraphs covering: communication philosophy for this change, tone and style guidance, key principles, and overall approach]

KEY MESSAGES
Core Message: [One overarching message for all audiences]
For Leadership: [Tailored message emphasising business outcomes]
For Managers: [Tailored message emphasising their role and support]
For Frontline Employees: [Tailored message emphasising WIIFM]
For Customers/External Stakeholders: [If applicable]

AUDIENCE SEGMENTS
Audience: [Name]
Size: [Estimated]
Current Awareness Level: [Unaware / Aware / Understanding / Committed]
Communication Needs: [What they need to know, feel, and do]
Preferred Channels: [List]
Sender: [Who should deliver messages to this group]

COMMUNICATIONS CALENDAR
Timing: [Phase or milestone]
Audience: [Who receives this]
Message Focus: [What is communicated]
Channel: [Email / Town Hall / Team Meeting / Intranet / etc.]
Sender: [Who delivers it]
Owner: [Who creates it]

CHANNEL STRATEGY
[For each channel: how it will be used, frequency, and governance]

DRAFT COMMUNICATIONS

DRAFT 1: SPONSOR ANNOUNCEMENT EMAIL
[Subject line + full email body]

DRAFT 2: MANAGER TALKING POINTS
[Bulleted talking points for managers to use in team meetings]

DRAFT 3: ALL-EMPLOYEE FAQ
[10-12 anticipated questions with clear, honest answers]

DRAFT 4: CHANGE CHAMPION BRIEFING
[Brief for change champions explaining their role and key messages]

MEASUREMENT & FEEDBACK
[How communication effectiveness will be measured]
`;

var PROMPT_TEMPLATE = `
You are an expert change management consultant. Custom templates have not yet been loaded.

Based on the project artifacts provided, produce a Project Summary Sheet capturing the essential information that would pre-fill any standard change management template.

Structure your response EXACTLY as follows:

PROJECT IDENTIFICATION
Project/Change Name: [name]
Project ID/Code: [if mentioned, else TBD]
Organisation/Business Unit: [if mentioned]
Executive Sponsor: [name and title]
Change Management Lead: [name and title]
Project Manager: [name and title]
Date Created: [today]
Document Version: 1.0

CHANGE DESCRIPTION
[3-4 sentence description of what is changing, suitable for use in any template header]

CHANGE CLASSIFICATION
Type: [Technology / Process / Organisational / Policy / Cultural]
Complexity: [High / Medium / Low]
Scale: [Enterprise-wide / Departmental / Team-level]
Duration: [Timeframe]
Urgency: [Critical / High / Medium / Low]

BUSINESS CASE SUMMARY
Problem/Opportunity: [1-2 sentences]
Expected Benefits:
- [Benefit]
Success Criteria:
- [Criterion]
Investment Required: [if mentioned, else TBD]

AFFECTED POPULATIONS
[Group Name | Count | Impact Level | Primary Location — one row per group]

KEY DATES
[All identified dates or milestones in chronological order]

DEPENDENCIES & CONSTRAINTS
Dependencies:
- [Item]
Constraints:
- [Item]
Assumptions:
- [Item]

APPROVALS REQUIRED
[List all approval gates identified]

GLOSSARY
[Key terms, acronyms, and project-specific language with definitions]
`;
