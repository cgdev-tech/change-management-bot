var DOC_META = {
  impact_assessment: { title: 'Change Impact Assessment' },
  kickoff_materials: { title: 'Change Management Kickoff Materials & Timeline' },
  communications:    { title: 'Change Management Communications Plan' },
  template:          { title: 'Project Summary Sheet' },
};

var SECTION_HEADERS = {
  impact_assessment: [
    'EXECUTIVE SUMMARY', 'CHANGE OVERVIEW', 'SCOPE OF CHANGE',
    'STAKEHOLDER IMPACT ANALYSIS', 'CHANGE IMPACTS BY DIMENSION',
    'KEY RISKS', 'CHANGE READINESS INDICATORS', 'RECOMMENDED CHANGE ACTIVITIES',
  ],
  kickoff_materials: [
    'PROJECT OVERVIEW', 'THE CASE FOR CHANGE', 'STAKEHOLDER ROLES & RESPONSIBILITIES',
    'SUCCESS METRICS', 'CHANGE JOURNEY OVERVIEW', 'CHANGE TIMELINE',
    'CRITICAL PATH DEPENDENCIES', 'RISKS & MITIGATION', 'NEXT STEPS (30 DAYS)',
    'KICKOFF AGENDA TEMPLATE',
  ],
  communications: [
    'COMMUNICATIONS STRATEGY OVERVIEW', 'KEY MESSAGES', 'AUDIENCE SEGMENTS',
    'COMMUNICATIONS CALENDAR', 'CHANNEL STRATEGY', 'DRAFT COMMUNICATIONS',
    'DRAFT 1: SPONSOR ANNOUNCEMENT EMAIL', 'DRAFT 2: MANAGER TALKING POINTS',
    'DRAFT 3: ALL-EMPLOYEE FAQ', 'DRAFT 4: CHANGE CHAMPION BRIEFING',
    'MEASUREMENT & FEEDBACK',
  ],
  template: [
    'PROJECT IDENTIFICATION', 'CHANGE DESCRIPTION', 'CHANGE CLASSIFICATION',
    'BUSINESS CASE SUMMARY', 'AFFECTED POPULATIONS', 'KEY DATES',
    'DEPENDENCIES & CONSTRAINTS', 'APPROVALS REQUIRED', 'GLOSSARY',
  ],
};

// Brand colour: dark teal
var BRAND_COLOR = { red: 0.102, green: 0.337, blue: 0.463 };
var ACCENT_COLOR = { red: 0.153, green: 0.525, blue: 0.671 };

/**
 * Creates a Google Doc from the Gemini-generated content and returns its URL.
 */
function buildGoogleDoc(type, content) {
  var meta = DOC_META[type] || { title: type };
  var headers = SECTION_HEADERS[type] || [];

  var doc = DocumentApp.create(meta.title);
  var body = doc.getBody();
  body.clear();

  // Set default font
  body.setAttributes({
    [DocumentApp.Attribute.FONT_FAMILY]: 'Calibri',
    [DocumentApp.Attribute.FONT_SIZE]: 11,
  });

  // Document title
  var titlePara = body.appendParagraph(meta.title.toUpperCase());
  titlePara.setHeading(DocumentApp.ParagraphHeading.TITLE);
  titlePara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  styleTitle(titlePara);

  // Subtitle / date line
  var dateLine = body.appendParagraph('Generated ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMMM d, yyyy'));
  dateLine.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  dateLine.editAsText().setForegroundColor('#888888').setFontSize(10);

  body.appendParagraph('');

  // Parse and write content lines
  var lines = content.split('\n');

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    var trimmed = line.trim();

    if (!trimmed) {
      body.appendParagraph('');
      continue;
    }

    // H1 section headers
    if (headers.indexOf(trimmed) !== -1) {
      var h1 = body.appendParagraph(trimmed);
      h1.setHeading(DocumentApp.ParagraphHeading.HEADING1);
      styleHeading1(h1);
      continue;
    }

    // Phase / Group sub-headers
    if (/^(Phase|Group|Audience|Timing):\s/.test(trimmed)) {
      var h2 = body.appendParagraph(trimmed);
      h2.setHeading(DocumentApp.ParagraphHeading.HEADING2);
      styleHeading2(h2);
      continue;
    }

    // Bold label: value lines (e.g. "Change Name: Workday Implementation")
    var labelMatch = trimmed.match(/^([A-Z][A-Za-z \/&()]+):\s(.+)$/);
    if (labelMatch) {
      var para = body.appendParagraph('');
      var text = para.editAsText();
      var label = labelMatch[1] + ': ';
      var value = labelMatch[2];
      text.appendText(label);
      text.setBold(0, label.length - 1, true);
      text.setForegroundColor(0, label.length - 1, '#1B5676');
      text.appendText(value);
      para.setFontSize(11);
      continue;
    }

    // Bold label with no value (label-only line)
    var labelOnly = trimmed.match(/^([A-Z][A-Za-z \/&()]+):$/);
    if (labelOnly) {
      var lp = body.appendParagraph(trimmed);
      lp.editAsText().setBold(true).setForegroundColor('#1B5676');
      lp.setFontSize(11);
      continue;
    }

    // Bullet points
    if (trimmed.charAt(0) === '-' || trimmed.charAt(0) === '•') {
      var bullet = body.appendParagraph('• ' + trimmed.replace(/^[-•]\s*/, ''));
      bullet.setIndentFirstLine(0);
      bullet.setIndentStart(18);
      bullet.setFontSize(11);
      continue;
    }

    // Numbered list
    if (/^\d+\.\s/.test(trimmed)) {
      var numbered = body.appendParagraph(trimmed);
      numbered.setIndentStart(18);
      numbered.setFontSize(11);
      continue;
    }

    // Q&A format (FAQs)
    if (/^Q\d*[.:]\s/.test(trimmed) || /^Q:\s/.test(trimmed)) {
      var qPara = body.appendParagraph(trimmed);
      qPara.editAsText().setBold(true);
      qPara.setFontSize(11);
      continue;
    }

    // Table rows (pipe-separated)
    if (trimmed.indexOf('|') !== -1) {
      var tPara = body.appendParagraph(trimmed);
      tPara.setFontSize(10);
      tPara.editAsText().setFontFamily('Courier New');
      continue;
    }

    // Default paragraph
    var p = body.appendParagraph(trimmed);
    p.setFontSize(11);
  }

  doc.saveAndClose();
  return doc.getUrl();
}

// ── Styling helpers ───────────────────────────────────────────────────────────

function styleTitle(para) {
  var text = para.editAsText();
  text.setForegroundColor(rgbToHex(BRAND_COLOR));
  text.setFontSize(22);
  text.setBold(true);
  text.setFontFamily('Calibri');
}

function styleHeading1(para) {
  var text = para.editAsText();
  text.setForegroundColor(rgbToHex(BRAND_COLOR));
  text.setFontSize(14);
  text.setBold(true);
  text.setFontFamily('Calibri');
  para.setSpaceBefore(16);
  para.setSpaceAfter(4);
}

function styleHeading2(para) {
  var text = para.editAsText();
  text.setForegroundColor(rgbToHex(ACCENT_COLOR));
  text.setFontSize(12);
  text.setBold(true);
  text.setFontFamily('Calibri');
  para.setSpaceBefore(10);
  para.setSpaceAfter(2);
}

function rgbToHex(rgb) {
  var r = Math.round(rgb.red * 255).toString(16).padStart(2, '0');
  var g = Math.round(rgb.green * 255).toString(16).padStart(2, '0');
  var b = Math.round(rgb.blue * 255).toString(16).padStart(2, '0');
  return '#' + r + g + b;
}
