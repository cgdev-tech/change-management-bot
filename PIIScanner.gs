/**
 * PIIScanner.gs
 *
 * Scans extracted document text for:
 *   1. Confidentiality markings (CONFIDENTIAL, RESTRICTED, etc.)
 *   2. PII patterns (emails, phone numbers, national ID numbers, etc.)
 *
 * Called from the client (Index.html) via google.script.run BEFORE
 * any content is sent to Gemini, so the user can redact or acknowledge.
 *
 * Severity levels:
 *   HIGH   — identity / financial data (SSN, NI, card numbers, bank details)
 *   MEDIUM — contact data (email, phone)
 *   LOW    — indirect identifiers (IP addresses, employee IDs)
 */

// ── Confidentiality markers ────────────────────────────────────────────────────

var CONFIDENTIAL_MARKERS = [
  'STRICTLY CONFIDENTIAL',
  'CONFIDENTIAL',
  'HIGHLY RESTRICTED',
  'RESTRICTED',
  'PRIVATE AND CONFIDENTIAL',
  'SENSITIVE',
  'INTERNAL ONLY',
  'FOR INTERNAL USE ONLY',
  'NOT FOR DISTRIBUTION',
  'COMMERCIAL IN CONFIDENCE',
  'PROPRIETARY',
  'PRIVILEGED',
  'ATTORNEY-CLIENT PRIVILEGE',
  'PROTECTED',
  'SECRET',
  'CLASSIFIED',
];

// ── PII patterns ───────────────────────────────────────────────────────────────
// Each entry: { name, pattern (string), flags, severity, redactAs }
// Patterns are strings so they survive serialisation to/from the client.

var PII_PATTERNS = [

  // Identity documents
  {
    name: 'US Social Security Number',
    pattern: '\\b\\d{3}-\\d{2}-\\d{4}\\b',
    flags: 'g',
    severity: 'HIGH',
    redactAs: '[SSN REDACTED]',
  },
  {
    name: 'UK National Insurance Number',
    pattern: '\\b[A-CEGHJ-PR-TW-Z]{2}\\s?\\d{2}\\s?\\d{2}\\s?\\d{2}\\s?[A-D]\\b',
    flags: 'gi',
    severity: 'HIGH',
    redactAs: '[NI NUMBER REDACTED]',
  },
  {
    name: 'Passport Number',
    pattern: '\\b(?:passport\\s*(?:no\\.?|number|#)?\\s*:?\\s*)?[A-Z]{1,2}\\d{6,9}\\b',
    flags: 'gi',
    severity: 'HIGH',
    redactAs: '[PASSPORT NUMBER REDACTED]',
  },
  {
    name: "Driver's Licence Number",
    pattern: '\\b(?:driv(?:er(?:\'?s)?|ing)\\s+licen[cs]e?\\s*(?:no\\.?|number|#)?\\s*:?\\s*)[A-Z0-9]{5,20}\\b',
    flags: 'gi',
    severity: 'HIGH',
    redactAs: '[LICENCE NUMBER REDACTED]',
  },

  // Financial
  {
    name: 'Credit / Debit Card Number',
    pattern: '\\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12}|(?:\\d{4}[\\s\\-]){3}\\d{4})\\b',
    flags: 'g',
    severity: 'HIGH',
    redactAs: '[CARD NUMBER REDACTED]',
  },
  {
    name: 'UK Bank Sort Code',
    pattern: '\\b\\d{2}[\\-\\s]\\d{2}[\\-\\s]\\d{2}\\b',
    flags: 'g',
    severity: 'HIGH',
    redactAs: '[SORT CODE REDACTED]',
  },
  {
    name: 'UK Bank Account Number',
    pattern: '\\b(?:account\\s*(?:no\\.?|number|#)?\\s*:?\\s*)\\d{8}\\b',
    flags: 'gi',
    severity: 'HIGH',
    redactAs: '[ACCOUNT NUMBER REDACTED]',
  },
  {
    name: 'IBAN',
    pattern: '\\b[A-Z]{2}\\d{2}[A-Z0-9]{4}\\d{7}(?:[A-Z0-9]?){0,16}\\b',
    flags: 'g',
    severity: 'HIGH',
    redactAs: '[IBAN REDACTED]',
  },

  // Health
  {
    name: 'UK NHS Number',
    pattern: '\\b\\d{3}[\\s\\-]\\d{3}[\\s\\-]\\d{4}\\b',
    flags: 'g',
    severity: 'HIGH',
    redactAs: '[NHS NUMBER REDACTED]',
  },
  {
    name: 'Date of Birth',
    pattern: '\\b(?:d(?:ate\\s+)?o(?:f\\s+)?b(?:irth)?|dob|born(?:\\s+on)?)\\s*:?\\s*\\d{1,2}[\\s/\\-.]+\\d{1,2}[\\s/\\-.]+\\d{2,4}\\b',
    flags: 'gi',
    severity: 'HIGH',
    redactAs: '[DATE OF BIRTH REDACTED]',
  },

  // Contact
  {
    name: 'Email Address',
    pattern: '[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}',
    flags: 'gi',
    severity: 'MEDIUM',
    redactAs: '[EMAIL REDACTED]',
  },
  {
    name: 'UK Phone Number',
    pattern: '\\b(?:\\+44\\s?|0)(?:(?:\\d\\s?){9}|(?:\\d\\s?){10})\\b',
    flags: 'g',
    severity: 'MEDIUM',
    redactAs: '[PHONE REDACTED]',
  },
  {
    name: 'US / Canada Phone Number',
    pattern: '\\b(?:\\+1[\\s.\\-]?)?\\(?\\d{3}\\)?[\\s.\\-]?\\d{3}[\\s.\\-]?\\d{4}\\b',
    flags: 'g',
    severity: 'MEDIUM',
    redactAs: '[PHONE REDACTED]',
  },
  {
    name: 'Home / Physical Address',
    pattern: '\\b\\d{1,5}\\s+[A-Z][a-zA-Z\\s]+(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Court|Ct|Boulevard|Blvd|Way|Close|Place|Pl)\\b',
    flags: 'gi',
    severity: 'MEDIUM',
    redactAs: '[ADDRESS REDACTED]',
  },

  // Technical
  {
    name: 'IP Address',
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b',
    flags: 'g',
    severity: 'LOW',
    redactAs: '[IP ADDRESS REDACTED]',
  },
];

// ── Public functions (callable via google.script.run) ─────────────────────────

/**
 * Scans text for PII and confidentiality markers.
 * Returns an array of finding objects — empty array means clean.
 */
function scanForPII(text) {
  if (!text || !text.trim()) return [];

  var findings = [];
  var upperText = text.toUpperCase();

  // 1. Confidentiality markers
  var foundMarkers = CONFIDENTIAL_MARKERS.filter(function(marker) {
    return upperText.indexOf(marker) !== -1;
  });

  if (foundMarkers.length > 0) {
    findings.push({
      category: 'confidential',
      type: 'Confidentiality Marking',
      severity: 'HIGH',
      count: foundMarkers.length,
      examples: foundMarkers.slice(0, 5),
      description: 'Document contains explicit confidentiality or restriction markings.',
    });
  }

  // 2. PII patterns
  PII_PATTERNS.forEach(function(p) {
    var regex = new RegExp(p.pattern, p.flags);
    var matches = [];
    var match;

    // Use exec loop to avoid ReDoS on very long strings
    var safeText = text.length > 500000 ? text.substring(0, 500000) : text;
    regex.lastIndex = 0;

    while ((match = regex.exec(safeText)) !== null) {
      matches.push(match[0]);
      if (matches.length >= 20) break; // cap at 20 matches per type
    }

    if (matches.length > 0) {
      var examples = matches.slice(0, 3).map(function(m) {
        // Partially mask examples for display
        return maskExample(m, p.name);
      });

      findings.push({
        category: 'pii',
        type: p.name,
        severity: p.severity,
        count: matches.length,
        examples: examples,
        description: getPIIDescription(p.name),
      });
    }
  });

  // Sort: HIGH first, then MEDIUM, then LOW
  var order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  findings.sort(function(a, b) {
    return (order[a.severity] || 3) - (order[b.severity] || 3);
  });

  return findings;
}

/**
 * Redacts all detected PII from text.
 * Returns the redacted string and a summary of what was replaced.
 */
function redactPII(text) {
  if (!text) return { text: text, summary: [] };

  var redacted = text;
  var summary = [];

  PII_PATTERNS.forEach(function(p) {
    var regex = new RegExp(p.pattern, p.flags);
    var before = redacted;
    redacted = redacted.replace(regex, p.redactAs);
    if (redacted !== before) {
      summary.push(p.name);
    }
  });

  return { text: redacted, summary: summary };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function maskExample(value, type) {
  var v = value.trim();
  if (type === 'Email Address') {
    var parts = v.split('@');
    if (parts.length === 2) {
      return parts[0].substring(0, 2) + '***@' + parts[1];
    }
  }
  if (v.length <= 4) return '****';
  return v.substring(0, 2) + '****' + v.substring(v.length - 2);
}

function getPIIDescription(type) {
  var descriptions = {
    'US Social Security Number': 'Unique US government identity number.',
    'UK National Insurance Number': 'Unique UK government identity number.',
    'Passport Number': 'Government-issued travel document identifier.',
    "Driver's Licence Number": 'Government-issued driving licence identifier.',
    'Credit / Debit Card Number': 'Payment card number — financial PII.',
    'UK Bank Sort Code': 'UK bank routing code — financial PII.',
    'UK Bank Account Number': 'UK bank account identifier — financial PII.',
    'IBAN': 'International bank account number — financial PII.',
    'UK NHS Number': 'UK health service unique patient identifier.',
    'Date of Birth': 'Personal date of birth.',
    'Email Address': 'Personal or work email address.',
    'UK Phone Number': 'Personal or work telephone number.',
    'US / Canada Phone Number': 'Personal or work telephone number.',
    'Home / Physical Address': 'Residential or physical address.',
    'IP Address': 'Network identifier — may indirectly identify a person.',
  };
  return descriptions[type] || 'Potentially sensitive personal information.';
}
