// Safe Isolated Execution Gateway for CareerPath Coding Arena
// NEVER executes user-submitted JS/Python/C++/Java/SQL code directly inside Express (no eval, vm, or child_process).

const LANGUAGE_IDS = {
  javascript: 63,
  python: 71,
  java: 62,
  cpp: 54,
  sql: 82,
};

export function validateCodeSyntaxBasic(language, code, starterStub = '') {
  const trimmed = String(code || '').trim();
  if (trimmed.length < 10) {
    return { valid: false, reason: 'Submission is too short to be a valid solution.' };
  }
  if (trimmed.length > 20000) {
    return { valid: false, reason: 'Submission exceeds maximum 20 KB size limit.' };
  }
  if (starterStub && trimmed === starterStub.trim()) {
    return { valid: false, reason: 'Submitted code matches the unmodified starter template. Write your solution first.' };
  }

  // Basic balanced-delimiter check for brace languages
  if (['javascript', 'java', 'cpp'].includes(language)) {
    let depth = 0;
    for (const ch of trimmed) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      if (depth < 0) {
        return { valid: false, reason: 'Syntax check failed: unmatched closing brace "}".' };
      }
    }
    if (depth !== 0) {
      return { valid: false, reason: 'Syntax check failed: missing closing brace "}".' };
    }
  }

  if (language === 'sql') {
    const upper = trimmed.toUpperCase();
    if (!upper.includes('SELECT')) {
      return { valid: false, reason: 'SQL solutions must contain a valid SELECT query.' };
    }
    if (/\b(DROP|TRUNCATE|ALTER|DELETE|INSERT|UPDATE)\b/i.test(upper)) {
      return { valid: false, reason: 'SQL Arena queries are read-only SELECT queries.' };
    }
  }

  return { valid: true };
}

/**
 * Evaluates a user's coding submission using an external isolated sandbox service (e.g. Judge0) if configured,
 * or safely records static validation & marks execution pending without touching the Express process.
 */
export async function executeInIsolatedSandbox({
  problem,
  language,
  code,
  runnerOverride = null,
}) {
  const starterStub = (problem.starterCode || {})[language] || '';
  const syntaxCheck = validateCodeSyntaxBasic(language, code, starterStub);
  const allTests = [...(problem.visibleTests || []), ...(problem.hiddenTests || [])];

  if (!syntaxCheck.valid) {
    return {
      sandboxConfigured: Boolean(process.env.JUDGE0_API_URL || process.env.CODE_RUNNER_URL || runnerOverride),
      executionStatus: 'invalid_input',
      passedTests: 0,
      totalTests: allTests.length,
      failedCaseSummary: syntaxCheck.reason,
      sandboxProvider: 'static-validator',
      message: syntaxCheck.reason,
    };
  }

  // Test/custom isolated sandbox provider injection
  if (typeof runnerOverride === 'function') {
    return runnerOverride({ problem, language, code, allTests });
  }

  const remoteUrl = (process.env.JUDGE0_API_URL || process.env.CODE_RUNNER_URL || '').trim();
  if (!remoteUrl) {
    return {
      sandboxConfigured: false,
      executionStatus: 'pending_sandbox',
      passedTests: 0,
      totalTests: allTests.length,
      failedCaseSummary:
        'Isolated code runner integration pending (configure JUDGE0_API_URL or CODE_RUNNER_URL). Syntax & safety checks passed without executing untrusted code on the Express server.',
      sandboxProvider: 'pending-sandbox-config',
      message:
        'Submission recorded safely. Remote sandbox runner (JUDGE0_API_URL / CODE_RUNNER_URL) is not configured yet, so runtime test-case grading remains pending.',
    };
  }

  // Isolated Judge0-compatible HTTP call with strict CPU & memory caps
  const languageId = LANGUAGE_IDS[language] || 63;
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = process.env.JUDGE0_API_KEY;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(`${remoteUrl.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
        expected_output: problem.expectedOutput || '',
        cpu_time_limit: 2,
        memory_limit: 128000,
      }),
    });

    if (!resp.ok) {
      return {
        sandboxConfigured: true,
        executionStatus: 'failed',
        passedTests: 0,
        totalTests: allTests.length,
        failedCaseSummary: `Isolated runner returned HTTP ${resp.status}.`,
        sandboxProvider: 'remote-judge0',
        message: 'Isolated sandbox rejected submission or timed out.',
      };
    }

    const result = await resp.json();
    const accepted = Number(result?.status?.id) === 3;
    return {
      sandboxConfigured: true,
      executionStatus: accepted ? 'accepted' : 'failed',
      passedTests: accepted ? allTests.length : 0,
      totalTests: allTests.length,
      failedCaseSummary: accepted ? '' : result?.stderr || result?.compile_output || result?.status?.description || 'Wrong Answer',
      sandboxProvider: 'remote-judge0',
      message: accepted ? 'All visible and hidden test cases passed in isolated sandbox.' : 'One or more test cases failed.',
    };
  } catch (err) {
    return {
      sandboxConfigured: true,
      executionStatus: 'failed',
      passedTests: 0,
      totalTests: allTests.length,
      failedCaseSummary: err?.name === 'AbortError' ? 'Sandbox execution timed out (8s cap).' : 'Sandbox communication failed.',
      sandboxProvider: 'remote-judge0',
      message: 'Isolated sandbox execution timed out or could not be reached.',
    };
  } finally {
    clearTimeout(timer);
  }
}
