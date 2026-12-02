// Rich educational curriculum & evidence-validation model for all skills (Part 5 & Part 10).
// Every skill gets structured topics (explanation, codeExample, realWorldApplication, practiceQuestion, expectedOutcome),
// common mistakes, practice exercises, mini-project ideas, interview questions, evaluation criteria, and a 3-question quiz.

const CORE_TOPICS = {
  html: {
    whatIs: 'HTML (HyperText Markup Language) defines the semantic structure and meaning of content on web pages—headings, forms, navigation, tables, and media.',
    whyImportant: 'Every browser interface—even React and Next.js apps—renders HTML underneath. Accessible semantic HTML makes websites usable for screen readers, keyboards, and search engines.',
    whereUsed: 'Landing pages, login/signup forms, email templates, documentation portals, and React JSX templates.',
    prerequisites: ['No programming prerequisites needed — ideal starting point for beginners.'],
    topics: [
      {
        title: '1. Document Structure & Semantic Landmarks',
        explanation: 'Every HTML5 page starts with <!DOCTYPE html>, <html>, <head> metadata, and <body> landmarks like <header>, <main>, <nav>, and <footer>.',
        codeExample: `<!doctype html>\n<html lang="en">\n  <head><title>Student Portfolio</title></head>\n  <body>\n    <header><nav><a href="#projects">Projects</a></nav></header>\n    <main><h1>Hi, I am Sammed</h1></main>\n  </body>\n</html>`,
        realWorldApplication: 'Screen readers jump straight to <main> and <nav> instead of forcing users to listen to repeated menus.',
        practiceQuestion: 'Why should you use <button> instead of <div onclick="..."> for clickable actions?',
        expectedOutcome: 'Understand semantic tags and built-in keyboard/screen-reader accessibility.',
      },
      {
        title: '2. Headings, Lists, Links & Media',
        explanation: 'Use a single <h1> for the main page title, followed sequentially by <h2> and <h3>. Always add descriptive alt text to <img> tags.',
        codeExample: `<section id="projects">\n  <h2>Featured Projects</h2>\n  <ul>\n    <li><a href="https://github.com/example">Study Tracker</a></li>\n  </ul>\n  <img src="preview.png" alt="Study Tracker dashboard screenshot" />\n</section>`,
        realWorldApplication: 'Clear heading hierarchy powers documentation table-of-contents and accessible image fallbacks.',
        practiceQuestion: 'What happens when an image fails to load if an alt attribute is provided?',
        expectedOutcome: 'Structure readable content and accessible media cleanly.',
      },
      {
        title: '3. Accessible HTML Forms & Validation',
        explanation: 'Forms collect user input via <form>, <label for="...">, <input>, <select>, and native attributes like required and type="email".',
        codeExample: `<form>\n  <label for="email">College Email</label>\n  <input id="email" type="email" required placeholder="you@college.edu" />\n  <button type="submit">Join Workshop</button>\n</form>`,
        realWorldApplication: 'Registration, login, search bars, and checkout flows rely on properly labeled form controls.',
        practiceQuestion: 'How do you explicitly associate a <label> with an <input> element?',
        expectedOutcome: 'Build accessible forms with native browser validation.',
      },
    ],
    commonMistakes: [
      'Using <div> for everything instead of <main>, <nav>, <section>, and <button>.',
      'Skipping <label> elements or relying only on placeholder text.',
      'Jumping from <h1> directly to <h4> just for smaller text size instead of styling with CSS.',
    ],
    practiceExercises: [
      'Build a single-page personal bio using header, nav, main, section, and footer landmarks.',
      'Create a 4-field college club registration form with email, year dropdown, and required validation.',
    ],
    miniProjects: ['Personal Student Resume Webpage (HTML only)', 'Campus Event Schedule & RSVP Form Page'],
    interviewQuestions: [
      'What is semantic HTML and why does it matter for accessibility?',
      'What is the difference between <button>, <a>, and <div>?',
      'Why is pairing <label for> with <input id> important?',
    ],
    evaluationCriteria:
      'You are Proficient when you can write valid semantic HTML5 pages from memory, wire accessible forms with labels, and structure content without div-soup.',
    quiz: [
      {
        question: 'Which HTML element should wrap the primary unique content of a webpage?',
        options: ['<div id="content">', '<main>', '<section>', '<header>'],
        correctIndex: 1,
        explanation: '<main> is the semantic landmark specifically meant for the dominant unique content of the document.',
      },
      {
        question: 'Which attribute connects a <label> element to a specific <input>?',
        options: ['name', 'type', 'for (matching input id)', 'placeholder'],
        correctIndex: 2,
        explanation: 'Matching <label for="x"> with <input id="x"> links them for screen readers and lets clicking the label focus the input.',
      },
      {
        question: 'Why are native <button> elements preferred over clickable <div> elements?',
        options: [
          'They automatically support keyboard focus, Enter/Space activation, and button role semantics',
          'They load faster over HTTP',
          '<div> elements cannot have CSS click styles',
          'Buttons do not need JavaScript',
        ],
        correctIndex: 0,
        explanation: 'Native <button> elements give keyboard tabbing, Enter/Space triggers, and screen-reader role="button" automatically.',
      },
    ],
  },

  css: {
    whatIs: 'CSS (Cascading Style Sheets) controls layout, spacing, colors, typography, and responsive behavior across screen sizes.',
    whyImportant: 'Great visual hierarchy and responsive layouts turn raw HTML into polished interfaces that work cleanly on both phones and wide monitors.',
    whereUsed: 'Responsive grids, navigation bars, dark/light themes, button states, and Tailwind/CSS component systems.',
    prerequisites: ['HTML document structure and basic elements.'],
    topics: [
      {
        title: '1. The Box Model (Margin, Border, Padding, Content)',
        explanation: 'Every element is a rectangular box. Using box-sizing: border-box makes width/height predictable because padding stays inside the declared width.',
        codeExample: `* { box-sizing: border-box; }\n.card {\n  padding: 1.25rem;\n  border: 1px solid #334155;\n  border-radius: 12px;\n  margin-bottom: 1rem;\n}`,
        realWorldApplication: 'Prevents unexpected horizontal overflow when cards have padding and borders.',
        practiceQuestion: 'What is the difference between padding and margin?',
        expectedOutcome: 'Control spacing accurately without layout overflow.',
      },
      {
        title: '2. Flexbox & CSS Grid Layouts',
        explanation: 'Flexbox aligns items along one row or column; CSS Grid arranges two-dimensional rows and columns effortlessly.',
        codeExample: `.navbar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }\n.grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n  gap: 1.25rem;\n}`,
        realWorldApplication: 'Responsive card grids and top navigation bars across SaaS dashboards.',
        practiceQuestion: 'When should you pick CSS Grid over Flexbox?',
        expectedOutcome: 'Build responsive multi-column card layouts and aligned navbars.',
      },
      {
        title: '3. Responsive Media Queries & CSS Variables',
        explanation: 'Design mobile-first, enhance with @media (min-width: 768px), and store theme colors in :root custom properties.',
        codeExample: `:root { --bg: #070b14; --text: #f8fafc; }\n@media (min-width: 768px) {\n  .sidebar { display: block; width: 260px; }\n}`,
        realWorldApplication: 'Powering dark/light theme toggles and collapsing sidebars on mobile.',
        practiceQuestion: 'Why is mobile-first CSS often cleaner than desktop-first?',
        expectedOutcome: 'Adapt layouts cleanly from 375px mobile up to desktop.',
      },
    ],
    commonMistakes: [
      'Hardcoding fixed pixel widths (e.g., width: 800px) that break on mobile screens.',
      'Overusing position: absolute instead of Flexbox or Grid.',
    ],
    practiceExercises: [
      'Build a responsive 3-card pricing/feature grid that stacks on mobile without horizontal scrolling.',
      'Create a sticky top navbar using Flexbox with logo left and links right.',
    ],
    miniProjects: ['Responsive Developer Portfolio Layout', 'Dark/Light Theme Card Gallery'],
    interviewQuestions: [
      'Explain box-sizing: border-box vs content-box.',
      'Compare Flexbox and CSS Grid.',
      'How does CSS specificity work?',
    ],
    evaluationCriteria:
      'Proficient when you can build responsive Flexbox/Grid layouts from scratch and debug overflow/alignment in browser DevTools.',
    quiz: [
      {
        question: 'What does box-sizing: border-box do?',
        options: [
          'Includes padding and border inside the element’s declared width and height',
          'Removes all borders automatically',
          'Centers the element horizontally',
          'Disables margin collapsing',
        ],
        correctIndex: 0,
        explanation: 'With border-box, padding and border do not increase the outer box width beyond the specified width.',
      },
      {
        question: 'Which Flexbox property spaces items evenly along the main horizontal axis?',
        options: ['align-items: center', 'justify-content: space-between', 'flex-wrap: wrap', 'grid-gap'],
        correctIndex: 1,
        explanation: 'justify-content controls main-axis distribution; align-items controls cross-axis alignment.',
      },
      {
        question: 'Which CSS Grid expression creates responsive columns that wrap automatically with a 250px minimum?',
        options: [
          'grid-template-columns: repeat(auto-fit, minmax(250px, 1fr))',
          'display: inline-grid; width: 250px',
          'flex-direction: column',
          'grid-auto-flow: dense',
        ],
        correctIndex: 0,
        explanation: 'repeat(auto-fit, minmax(250px, 1fr)) automatically fits as many >=250px columns as fit in the viewport.',
      },
    ],
  },

  javascript: {
    whatIs: 'JavaScript is the programming language of the browser (and Node.js servers) used to make websites interactive, fetch data, and run application logic.',
    whyImportant: 'JavaScript is mandatory before learning React, TypeScript, or Express.js. Understanding closures, async/await, and array methods unlocks modern web engineering.',
    whereUsed: 'Interactive UI events, API data fetching, client-side validation, Node.js servers, and state updates.',
    prerequisites: ['Basic HTML and CSS knowledge so you can manipulate real page elements.'],
    topics: [
      {
        title: '1. Variables, Data Types & Operators',
        explanation: 'Prefer const by default and let when reassignment is needed. Understand primitives (string, number, boolean, null, undefined) and strict equality (===).',
        codeExample: `const studentName = "Aarav";\nlet completedModules = 2;\ncompletedModules += 1;\nconsole.log(completedModules === 3); // true`,
        realWorldApplication: 'Tracking user form inputs, scores, and toggle states safely without accidental type coercion bugs.',
        practiceQuestion: 'Why should you prefer === over == in JavaScript?',
        expectedOutcome: 'Declare immutable bindings cleanly and avoid coercion bugs.',
      },
      {
        title: '2. Conditional Statements, Loops & Functions',
        explanation: 'Use if/else, ternary expressions, arrow functions, and clear pure helper functions to keep logic modular.',
        codeExample: `const getLevel = (score) => {\n  if (score >= 86) return "Strongly Prepared";\n  if (score >= 51) return "Developing Skills";\n  return "Building Foundations";\n};`,
        realWorldApplication: 'Computing readiness levels, validating form rules, and transforming API records.',
        practiceQuestion: 'Write an arrow function isPassing(score) returning true when score >= 60.',
        expectedOutcome: 'Write clean reusable functions and conditional branches.',
      },
      {
        title: '3. Arrays, Objects & Modern ES6+ Methods',
        explanation: 'Master .map(), .filter(), .reduce(), object destructuring, and spread syntax ({ ...obj }) used heavily in React.',
        codeExample: `const skills = [{ name: "HTML", done: true }, { name: "SQL", done: false }];\nconst pending = skills.filter((s) => !s.done).map((s) => s.name);\nconsole.log(pending); // ["SQL"]`,
        realWorldApplication: 'Filtering search results, rendering lists in React, and computing weighted totals.',
        practiceQuestion: 'How does .filter() differ from .map()?',
        expectedOutcome: 'Transform and filter data arrays immutably.',
      },
      {
        title: '4. DOM Manipulation & Events',
        explanation: 'Select elements with querySelector, update textContent cleanly, and listen to click/input/submit events.',
        codeExample: `const btn = document.querySelector("#saveBtn");\nbtn?.addEventListener("click", () => {\n  console.log("Saved progress!");\n});`,
        realWorldApplication: 'Handling user clicks, live search filtering, and modal open/close interactions.',
        practiceQuestion: 'Why is textContent safer than innerHTML when displaying user-entered strings?',
        expectedOutcome: 'Attach event listeners and update DOM safely without XSS risks.',
      },
      {
        title: '5. Promises, Async/Await & Fetch API',
        explanation: 'Network requests are asynchronous. Use async/await with try/catch and check response.ok when calling REST APIs.',
        codeExample: `async function loadRoles() {\n  try {\n    const res = await fetch("/api/roles");\n    if (!res.ok) throw new Error("Failed");\n    return await res.json();\n  } catch (err) { console.error(err); }\n}`,
        realWorldApplication: 'Fetching backend JSON data and displaying loading/error states.',
        practiceQuestion: 'Does fetch() reject its Promise automatically on HTTP 404 or 500?',
        expectedOutcome: 'Write reliable async API calls with proper error handling.',
      },
    ],
    commonMistakes: [
      'Mutating state arrays directly with .push() instead of creating new arrays in React.',
      'Forgetting await before response.json() or forgetting to check res.ok.',
    ],
    practiceExercises: [
      'Write a function calculating weighted average from an array of { weight, score } items.',
      'Build a live search filter on an array of career roles with debounced input.',
    ],
    miniProjects: ['Interactive Quiz App with Score Breakdown', 'Public API Weather / GitHub Profile Explorer'],
    interviewQuestions: [
      'Explain var vs let vs const and hoisting.',
      'What is a closure and give a practical use case?',
      'How does the JavaScript Event Loop handle Promises vs setTimeout?',
    ],
    evaluationCriteria:
      'Proficient when you can transform nested arrays with map/filter/reduce, handle async fetch errors cleanly, and explain closures and scope.',
    quiz: [
      {
        question: 'Which array method returns a NEW array containing only elements that pass a condition?',
        options: ['.forEach()', '.filter()', '.reduce()', '.find()'],
        correctIndex: 1,
        explanation: '.filter() returns a new array of all items for which the callback returns truthy.',
      },
      {
        question: 'What happens when fetch("/api/missing") receives an HTTP 404 response?',
        options: [
          'The Promise resolves with response.ok === false',
          'The Promise automatically rejects into catch()',
          'JavaScript retries 3 times automatically',
          'response.json() returns null silently',
        ],
        correctIndex: 0,
        explanation: 'fetch() only rejects on network failures; HTTP 4xx/5xx responses resolve with response.ok === false.',
      },
      {
        question: 'Why should user-provided text be inserted using element.textContent instead of element.innerHTML?',
        options: [
          'textContent prevents Cross-Site Scripting (XSS) by treating input as plain text, not HTML',
          'innerHTML only works in TypeScript',
          'textContent automatically styles fonts',
          'innerHTML cannot render numbers',
        ],
        correctIndex: 0,
        explanation: 'innerHTML parses HTML/script tags, opening XSS risks if untrusted text is injected.',
      },
    ],
  },

  react: {
    whatIs: 'React is a declarative component-based library for building interactive user interfaces where UI updates automatically when state changes.',
    whyImportant: 'React is the most widely used frontend UI library in web internships and SaaS products.',
    whereUsed: 'Single-page web apps, dashboards, interactive forms, and reusable design-system components.',
    prerequisites: ['HTML, CSS, and JavaScript (especially functions, ES6 modules, destructuring, .map/.filter, and async/await).'],
    topics: [
      {
        title: '1. Components, JSX & Props',
        explanation: 'Break interfaces into small reusable functions that accept read-only props and return JSX.',
        codeExample: `function SkillBadge({ name, status }) {\n  return <span className="badge">{name}: {status}</span>;\n}`,
        realWorldApplication: 'Reusing cards, buttons, modals, and list items consistently across pages.',
        practiceQuestion: 'Can a child component mutate its incoming props directly?',
        expectedOutcome: 'Compose clean modular UI components with unidirectional data flow.',
      },
      {
        title: '2. State (useState) & Controlled Inputs',
        explanation: 'useState holds interactive component memory; updating state triggers a clean re-render.',
        codeExample: `const [query, setQuery] = useState("");\nreturn <input value={query} onChange={(e) => setQuery(e.target.value)} />;`,
        realWorldApplication: 'Live search bars, tabs, accordion toggles, and multi-step forms.',
        practiceQuestion: 'Why must you update state with setState(newArray) instead of array.push()?',
        expectedOutcome: 'Manage interactive UI state immutably.',
      },
      {
        title: '3. Effects (useEffect) & Data Fetching',
        explanation: 'Synchronize with external APIs cleanly inside useEffect with accurate dependency arrays and cleanup.',
        codeExample: `useEffect(() => {\n  let active = true;\n  fetch("/api/roles").then(r => r.json()).then(d => { if (active) setRoles(d.roles); });\n  return () => { active = false; };\n}, []);`,
        realWorldApplication: 'Loading API data on page mount without memory leaks or infinite loops.',
        practiceQuestion: 'What happens if you omit the dependency array [] on a useEffect that calls setState?',
        expectedOutcome: 'Fetch data reliably with loading and error states.',
      },
    ],
    commonMistakes: [
      'Using array index as key prop on lists that get filtered or reordered.',
      'Triggering infinite re-renders by updating state unconditionally inside useEffect.',
    ],
    practiceExercises: [
      'Build a filterable task list with add, complete toggle, and category filter pills.',
      'Fetch public JSON data and render skeleton loading, error retry, and empty states.',
    ],
    miniProjects: ['Interactive Skill Assessment Matrix', 'Multi-Step Student Onboarding Wizard'],
    interviewQuestions: [
      'Why do lists in React require a stable key prop?',
      'Explain controlled vs uncontrolled form inputs.',
      'What causes unnecessary re-renders and how do you diagnose them?',
    ],
    evaluationCriteria:
      'Proficient when you design modular components, lift state cleanly, handle async loading/errors, and avoid common useEffect pitfalls.',
    quiz: [
      {
        question: 'Why does React need a unique, stable `key` prop when rendering arrays?',
        options: [
          'To accurately track which items were added, moved, or removed across renders',
          'To apply CSS classes automatically',
          'To encrypt component props',
          'Keys are only required for TypeScript',
        ],
        correctIndex: 0,
        explanation: 'Stable keys let React reconcile list changes cleanly without losing input focus or mixing up item state.',
      },
      {
        question: 'What happens if you mutate a state array directly via `items.push(x); setItems(items)`?',
        options: [
          'React may skip re-rendering because the array reference did not change',
          'React throws a compile error',
          'It doubles the array length',
          'It deletes previous items',
        ],
        correctIndex: 0,
        explanation: 'React compares object references with Object.is; always create a new copy `[...items, x]`.',
      },
      {
        question: 'When does a `useEffect(() => { ... }, [])` callback run?',
        options: ['Only after initial mount (and cleanup on unmount)', 'Before every single keystroke', 'Only on server render', 'Only when state changes'],
        correctIndex: 0,
        explanation: 'An empty dependency array `[]` runs the effect once after initial mount.',
      },
    ],
  },

  sql: {
    whatIs: 'SQL (Structured Query Language) is the universal language for querying, filtering, joining, and modeling structured data in relational databases.',
    whyImportant: 'Almost every backend, data analyst, data science, and SDE internship tests SQL joins, grouping, and relational thinking.',
    whereUsed: 'User accounts, analytics dashboards, transactional orders, leaderboards, and reporting pipelines.',
    prerequisites: ['Basic understanding of tables, rows, and columns (like spreadsheets).'],
    topics: [
      {
        title: '1. SELECT, WHERE, ORDER BY & Aggregations',
        explanation: 'Filter rows with WHERE, group with GROUP BY, and aggregate with COUNT, SUM, and AVG.',
        codeExample: `SELECT category, COUNT(*) AS skill_count\nFROM skills\nWHERE importance_level = 'Essential'\nGROUP BY category\nORDER BY skill_count DESC;`,
        realWorldApplication: 'Summarizing how many skills or orders belong to each category.',
        practiceQuestion: 'What is the difference between WHERE and HAVING?',
        expectedOutcome: 'Write accurate summary queries on single tables.',
      },
      {
        title: '2. INNER JOIN, LEFT JOIN & Foreign Keys',
        explanation: 'Connect normalized tables cleanly without duplicating data. LEFT JOIN preserves unmatched left-side rows (e.g., skills not yet started).',
        codeExample: `SELECT s.skill_name, COALESCE(us.status, 'Not Started') AS status\nFROM skills s\nLEFT JOIN user_skills us ON us.skill_id = s.id AND us.user_id = ?;`,
        realWorldApplication: 'Combining skills catalog with per-student progress cleanly.',
        practiceQuestion: 'When would INNER JOIN drop rows that LEFT JOIN keeps?',
        expectedOutcome: 'Join multi-table schemas reliably without losing unassessed rows.',
      },
    ],
    commonMistakes: [
      'Forgetting GROUP BY columns when mixing aggregated and non-aggregated SELECT fields.',
      'Using INNER JOIN when you still need rows with no matching child record (use LEFT JOIN!).',
    ],
    practiceExercises: [
      'Complete lessons 1–12 on SQLBolt.',
      'Write a query finding top 3 roles by count of Essential skills.',
    ],
    miniProjects: ['College Placement Trends SQL Case Study', 'Library Book Lending Schema & Reports'],
    interviewQuestions: [
      'Explain INNER JOIN vs LEFT JOIN with an example.',
      'Why do database indexes speed up SELECT queries and slow down writes slightly?',
      'What is a foreign key constraint?',
    ],
    evaluationCriteria:
      'Proficient when you write multi-table JOINs, GROUP BY/HAVING queries, and design normalized schemas with foreign keys.',
    quiz: [
      {
        question: 'Which clause filters aggregated groups AFTER GROUP BY runs?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        correctIndex: 1,
        explanation: 'WHERE filters individual rows before grouping; HAVING filters grouped aggregates.',
      },
      {
        question: 'You want ALL students and their submitted project count (including students with 0 projects). Which join do you use?',
        options: ['INNER JOIN', 'LEFT JOIN from students to projects', 'CROSS JOIN', 'RIGHT JOIN without WHERE'],
        correctIndex: 1,
        explanation: 'LEFT JOIN keeps all rows from the left table (students) even when no matching project exists.',
      },
      {
        question: 'What does a PRIMARY KEY guarantee in a relational table?',
        options: [
          'Every row has a unique, non-null identifier',
          'Columns are sorted alphabetically',
          'Data is automatically encrypted',
          'Only 100 rows can exist',
        ],
        correctIndex: 0,
        explanation: 'A primary key uniquely identifies each row and cannot contain NULL.',
      },
    ],
  },

  git: {
    whatIs: 'Git is a distributed version control system that tracks code history, enables safe branching, and lets teams collaborate via GitHub pull requests.',
    whyImportant: 'Every software internship requires Git daily. Clean commit history and conflict resolution prevent lost code.',
    whereUsed: 'Individual projects, hackathon teams, open-source contributions, and CI/CD pipelines.',
    prerequisites: ['Basic command-line navigation (cd, ls/dir).'],
    topics: [
      {
        title: '1. Staging, Committing & Viewing History',
        explanation: 'Track changes in three areas: Working Directory -> Staging Area (git add) -> Repository History (git commit).',
        codeExample: `git status\ngit add src/pages/DashboardPage.tsx\ngit commit -m "Improve dashboard next-action card"\ngit log --oneline -n 5`,
        realWorldApplication: 'Creating clean checkpoints so you can inspect or undo mistakes anytime.',
        practiceQuestion: 'What does `git status` show you?',
        expectedOutcome: 'Stage intentional files cleanly without committing junk or secrets.',
      },
      {
        title: '2. Branching, Merging & Pull Requests',
        explanation: 'Develop new features on separate branches (git checkout -b feat/planner) so main always stays clean and deployable.',
        codeExample: `git checkout -b feat/skill-quiz\n# make commits...\ngit push -u origin feat/skill-quiz`,
        realWorldApplication: 'Collaborating with teammates on the same repository simultaneously.',
        practiceQuestion: 'Why avoid committing half-broken experiments directly to main?',
        expectedOutcome: 'Work cleanly with feature branches and pull requests.',
      },
    ],
    commonMistakes: [
      'Committing node_modules/ or .env files containing secrets because .gitignore was missing.',
      'Writing vague commit messages like "fix" or "asdf".',
    ],
    practiceExercises: [
      'Create a feature branch, make 2 focused commits, merge back into main.',
      'Add a .gitignore file ignoring node_modules and .env.',
    ],
    miniProjects: ['Open-Source README Fix Pull Request', 'Team Hackathon Branching Workflow'],
    interviewQuestions: [
      'What is the difference between git fetch and git pull?',
      'How do you resolve a merge conflict?',
      'Why is .gitignore critical before your first push?',
    ],
    evaluationCriteria:
      'Proficient when you use branches, resolve simple merge conflicts calmly, and maintain clean .gitignore hygiene.',
    quiz: [
      {
        question: 'Which command moves modified files into the staging area before committing?',
        options: ['git push', 'git add', 'git init', 'git branch'],
        correctIndex: 1,
        explanation: '`git add` stages snapshots for the next `git commit`.',
      },
      {
        question: 'What is the safest way to keep API keys and node_modules out of Git history?',
        options: [
          'List them in .gitignore before staging and committing',
          'Rename .env to secret.txt',
          'Delete them after pushing',
          'Commit them to a separate branch',
        ],
        correctIndex: 0,
        explanation: 'Listing secrets and build directories in .gitignore prevents tracking them in commits.',
      },
      {
        question: 'What does `git checkout -b feat/roadmap` (or `git switch -c feat/roadmap`) do?',
        options: [
          'Creates and switches to a new branch named feat/roadmap',
          'Deletes the main branch',
          'Pushes code to GitHub',
          'Discards all uncommitted changes',
        ],
        correctIndex: 0,
        explanation: 'It creates a new branch from your current commit and switches your working tree onto it.',
      },
    ],
  },
};

import { EXTRA_BANK_QUESTIONS, EXPANDED_CORE_TOPICS } from './expandedCurriculum.js';

function resolveCoreKey(skillName = '') {
  const n = skillName.toLowerCase();
  if (n.includes('html')) return 'html';
  if (n === 'css' || n.includes('modern css') || n.includes('tailwind')) return 'css';
  if (n.includes('javascript')) return 'javascript';
  if (n.includes('react')) return 'react';
  if (n.includes('typescript')) return 'typescript';
  if (n === 'node.js' || n.includes('node.js / backend')) return 'node';
  if (n.includes('express')) return 'express';
  if (n.includes('auth') || n.includes('cryptography')) return 'auth';
  if (n === 'sql' || n.includes('sql ') || n.includes('postgresql') || n.includes('dbms')) return 'sql';
  if (n === 'git' || n.startsWith('git ') || n.startsWith('git,')) return 'git';
  if (n.includes('python')) return 'python';
  if (n.includes('numpy') || n.includes('pandas')) return 'numpy_pandas';
  if (n.includes('scikit-learn') || n.includes('supervised & unsupervised')) return 'ml_sklearn';
  if (n.includes('statistic') || n.includes('probability') || n.includes('a/b testing')) return 'statistics';
  if (n.includes('visualization') || n.includes('matplotlib') || n.includes('power bi')) return 'dataviz';
  if (n.includes('network') || n.includes('tcp/ip') || n.includes('http')) return 'networking';
  if (n.includes('linux')) return 'linux';
  if (n.includes('owasp') || n.includes('burp') || n.includes('portswigger')) return 'owasp';
  return null;
}

function getAllTopics() {
  return { ...CORE_TOPICS, ...EXPANDED_CORE_TOPICS };
}

function buildQuestionBankForTopic(coreKey, core) {
  const baseQuestions = (core.quiz || []).map((q, idx) => ({
    id: q.id || `${coreKey}-q${idx + 1}`,
    difficulty: q.difficulty || (idx === 0 ? 'Beginner' : idx === 1 ? 'Intermediate' : 'Scenario'),
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));
  const extras = EXTRA_BANK_QUESTIONS[coreKey] || [];
  return [...baseQuestions, ...extras];
}

function selectQuestions(bank, { shuffle = false, questionIds = null, count = 3 } = {}) {
  if (Array.isArray(questionIds) && questionIds.length > 0) {
    const byId = new Map(bank.map((q) => [q.id, q]));
    const exact = questionIds.map((id) => byId.get(id)).filter(Boolean);
    if (exact.length > 0) return exact;
  }
  if (!shuffle) {
    return bank.slice(0, Math.min(count, bank.length));
  }
  const copy = [...bank];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(Math.max(count, 4), copy.length));
}

export function getSkillCurriculum(skillRow, roleRow, options = {}) {
  const allTopics = getAllTopics();
  const coreKey = resolveCoreKey(skillRow.skill_name);
  const core = coreKey ? allTopics[coreKey] : null;
  const roleName = roleRow?.role_name || 'Software Engineering';

  if (core) {
    const bank = buildQuestionBankForTopic(coreKey, core);
    const selectedQuiz = selectQuestions(bank, {
      shuffle: Boolean(options.shuffle),
      questionIds: options.questionIds,
      count: options.shuffle ? 4 : 3,
    });

    return {
      skillId: skillRow.id,
      skillName: skillRow.skill_name,
      category: skillRow.category,
      roleName,
      contentDepth: 'full_lesson',
      contentDepthLabel: 'Full Interactive Lesson + Scenario Question Bank',
      importanceLevel: skillRow.importance_level,
      proficiencyLevel: skillRow.proficiency_level,
      estimatedDuration: `${skillRow.estimated_hours} hours (~${Math.max(1, Math.ceil(skillRow.estimated_hours / 6))} week${skillRow.estimated_hours > 6 ? 's' : ''} at 6 hrs/wk)`,
      whatIs: core.whatIs,
      whyImportant: core.whyImportant,
      whereUsed: core.whereUsed,
      prerequisites: core.prerequisites,
      topics: core.topics,
      commonMistakes: core.commonMistakes,
      practiceExercises: core.practiceExercises,
      miniProjects: core.miniProjects,
      interviewQuestions: core.interviewQuestions,
      evaluationCriteria: core.evaluationCriteria,
      recommendedResources: [
        { label: skillRow.resource_label, url: skillRow.resource_url },
      ],
      questionBankSize: bank.length,
      quiz: selectedQuiz,
    };
  }

  // Structured domain-aware curriculum for specialized skills not yet covered by bespoke full lessons
  const name = skillRow.skill_name;
  const cat = skillRow.category;
  const isBeginner = skillRow.proficiency_level === 'Beginner';
  const prereqText = isBeginner
    ? 'Basic computer and logical thinking skills; start directly with beginner documentation.'
    : `Foundational skills in ${roleName} (especially Beginner-level items in ${cat} or prior core phases).`;

  return {
    skillId: skillRow.id,
    skillName: name,
    category: cat,
    roleName,
    contentDepth: 'structured_guide',
    contentDepthLabel: 'Structured Study Guide (Topics, Mini-Project & Quiz)',
    importanceLevel: skillRow.importance_level,
    proficiencyLevel: skillRow.proficiency_level,
    estimatedDuration: `${skillRow.estimated_hours} hours (~${Math.max(1, Math.ceil(skillRow.estimated_hours / 6))} week${skillRow.estimated_hours > 6 ? 's' : ''} at 6 hrs/wk)`,
    whatIs: `${name} is a ${skillRow.proficiency_level.toLowerCase()} ${cat.toLowerCase()} capability for ${roleName}: ${skillRow.description}`,
    whyImportant:
      skillRow.importance_level === 'Essential'
        ? `As an Essential (${skillRow.importance_weight}x weighted) skill, ${name} appears consistently in ${roleName} internship workflows and technical evaluations.`
        : `${name} strengthens your ${cat} toolkit and prepares you for real-world ${roleName} collaboration.`,
    whereUsed: `Applied directly in production ${roleName} projects, portfolio builds, and team engineering workflows within ${cat}.`,
    prerequisites: [prereqText],
    topics: [
      {
        title: `1. Core Mental Model of ${name}`,
        explanation: `Understand what problem ${name} solves, its core building blocks (${skillRow.description}), and when engineers choose it.`,
        codeExample: `// Practical checklist for ${name}\n1. Read the official quickstart (${skillRow.resource_label})\n2. Reproduce a minimal working example locally\n3. Inspect inputs, outputs, and common error states`,
        realWorldApplication: `Used daily by ${roleName} teams to build reliable ${cat.toLowerCase()} capabilities.`,
        practiceQuestion: `In 2 sentences, what concrete problem does ${name} solve in a ${roleName} project?`,
        expectedOutcome: `Explain ${name} clearly without relying on buzzwords.`,
      },
      {
        title: `2. Hands-On Patterns & Error Handling`,
        explanation: `Move beyond syntax into practical workflows: configuration, input/edge-case validation, and debugging ${name} issues methodically.`,
        codeExample: `// Verification habit\n- Test the happy path first\n- Test an invalid input or missing dependency\n- Document setup steps in your project README`,
        realWorldApplication: `Helps interns debug real tickets independently rather than getting stuck on setup errors.`,
        practiceQuestion: `What is the first diagnostic step when a ${name} feature behaves unexpectedly?`,
        expectedOutcome: `Build and debug a small standalone ${name} exercise independently.`,
      },
      {
        title: `3. Integrating ${name} into a Portfolio Project`,
        explanation: `Combine ${name} with adjacent skills in ${roleName} to deliver an end-to-end working feature.`,
        codeExample: `// Portfolio integration goal\nScope -> Implement small feature -> Verify edge cases -> Push clean commit to GitHub`,
        realWorldApplication: `Demonstrates practical competence to internship reviewers far better than passive certificates.`,
        practiceQuestion: `How would you demonstrate ${name} inside a 2-minute project walkthrough?`,
        expectedOutcome: `Ship a small working component or module showcasing ${name}.`,
      },
    ],
    commonMistakes: [
      `Watching hours of passive videos about ${name} without writing or testing anything yourself.`,
      `Skipping error handling and edge-case checks after the first "happy path" works.`,
    ],
    practiceExercises: [
      `Follow the official ${skillRow.resource_label} quickstart and recreate the example without copy-pasting.`,
      `Break one working example intentionally, read the error message, and fix it cleanly.`,
    ],
    miniProjects: [
      `Focused ${name} Sandbox Exercise pushed to GitHub`,
      `Small feature module combining ${name} with your active ${roleName} starter project`,
    ],
    interviewQuestions: [
      `What problem does ${name} solve compared to simpler alternatives?`,
      `Walk through a challenge or bug you encountered while practicing ${name} and how you fixed it.`,
      `How does ${name} fit into the broader ${roleName} workflow?`,
    ],
    evaluationCriteria: `Self-reported "Familiar" means you understand core ideas; "Assessment-Verified" means you passed the knowledge check; "Project-Demonstrated" means you completed both a hands-on exercise and a mini-project using ${name}.`,
    recommendedResources: [{ label: skillRow.resource_label, url: skillRow.resource_url }],
    quiz: [
      {
        question: `Why is ${name} included in the ${roleName} skill roadmap?`,
        options: [
          `It directly supports ${cat} tasks (${skillRow.description.slice(0, 72)}...)`,
          'It is only used by senior executives',
          'It replaces Git and teamwork completely',
          'It is purely theoretical with no project application',
        ],
        correctIndex: 0,
        explanation: `${name} is mapped under ${cat} because ${skillRow.description}`,
      },
      {
        question: `What is the best evidence that you are truly Proficient in ${name}?`,
        options: [
          'Watching a 2-hour video at 2x speed',
          'Combining conceptual understanding with hands-on practice and a working mini-project',
          'Memorizing definitions without trying them',
          'Checking a box immediately without testing',
        ],
        correctIndex: 1,
        explanation: 'Real proficiency comes from applying concepts in exercises and projects, not passive viewing.',
      },
      {
        question: `When practicing ${name}, what should you do right after the basic "happy path" works?`,
        options: [
          'Test edge cases, read error outputs, and document how it works',
          'Delete the project immediately',
          'Skip testing and move to unrelated advanced tools',
          'Avoid using version control',
        ],
        correctIndex: 0,
        explanation: 'Testing edge cases and inspecting errors builds real debugging confidence.',
      },
    ],
  };
}
