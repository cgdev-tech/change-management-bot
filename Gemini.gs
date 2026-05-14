/**
 * Calls the Gemini REST API using the key stored in Script Properties.
 * No SDK needed — uses UrlFetchApp.
 */
function callGemini(prompt, context) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty('GEMINI_API_KEY');

  if (!apiKey) {
    throw new Error(
      'Gemini API key not set. Click the ⚙ Settings button and add your key.'
    );
  }

  const model = props.getProperty('GEMINI_MODEL') || 'gemini-1.5-pro';
  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    model +
    ':generateContent?key=' +
    apiKey;

  let fullPrompt = prompt + '\n\n---PROJECT ARTIFACTS---\n' + context;

  // Gemini 1.5 Pro supports ~1M tokens; cap at ~400k chars to stay safe
  if (fullPrompt.length > 400000) {
    fullPrompt = fullPrompt.substring(0, 400000) + '\n\n[...content truncated due to length...]';
  }

  const payload = {
    contents: [{ parts: [{ text: fullPrompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 8192,
      topP: 0.95,
    },
  };

  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  const code = response.getResponseCode();
  const body = response.getContentText();

  if (code !== 200) {
    let message = 'Gemini API error ' + code;
    try {
      const err = JSON.parse(body);
      message += ': ' + (err.error && err.error.message ? err.error.message : body);
    } catch (_) {
      message += ': ' + body.substring(0, 200);
    }
    throw new Error(message);
  }

  const result = JSON.parse(body);

  if (
    !result.candidates ||
    !result.candidates[0] ||
    !result.candidates[0].content
  ) {
    throw new Error('Gemini returned an empty response. Try again or simplify your input.');
  }

  return result.candidates[0].content.parts[0].text;
}
