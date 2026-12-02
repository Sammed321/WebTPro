// Structured 11-section deep career guides for all 12 roles (Part 4).
// Written in clear beginner-friendly language without unrealistic salary or placement guarantees.

const PROGRESSION_DEFAULT = [
  { stage: 'Beginner', focus: 'Core syntax, foundational concepts, and small guided exercises.' },
  { stage: 'Junior / Intern', focus: 'Scoped feature tickets, bug fixes, Git pull requests, and learning team tooling.' },
  { stage: 'Intermediate', focus: 'Owning end-to-end features, writing tests, and reasoning about trade-offs.' },
  { stage: 'Senior', focus: 'System architecture, mentoring peers, reliability, and cross-team technical decisions.' },
  { stage: 'Specialist / Lead', focus: 'Domain strategy, technical standards, and high-impact engineering leadership.' },
];

export const CAREER_GUIDES = {
  'fullstack-web-developer': {
    overview: {
      whatIsJob:
        'A Full Stack Web Developer builds both the user-facing interface (frontend) and the server logic and database layer (backend) of web applications.',
      whatTheyDo:
        'They connect interactive browser screens to APIs, validate user inputs, store data safely in databases, fix bugs across the stack, and deploy updates.',
      whyItExists:
        'Modern web products need cohesive user experiences backed by reliable data persistence. Full stack engineers bridge UI design and backend infrastructure, especially in fast-moving startup and product teams.',
      problemsSolved:
        'Turning product ideas into complete working web platforms—such as student portals, SaaS dashboards, booking systems, and collaborative tools.',
    },
    dailyResponsibilities: [
      'Build responsive React/TypeScript UI components from design specs.',
      'Write REST API routes, request validation, and authentication middleware.',
      'Query relational or document databases and debug slow or broken endpoints.',
      'Review pull requests on GitHub, write tests, and verify mobile responsiveness.',
    ],
    nonTechnicalSkills: [
      { skill: 'Clear Communication', detail: 'Explaining API contracts, blockers, and bug reproductions to teammates.' },
      { skill: 'Structured Problem Solving', detail: 'Isolating whether a bug lives in the browser UI, network request, server, or database.' },
      { skill: 'Team Collaboration', detail: 'Using Git branches, pull requests, and constructive code reviews.' },
      { skill: 'Critical Thinking', detail: 'Choosing simple, maintainable solutions over over-engineered frameworks.' },
      { skill: 'Documentation', detail: 'Writing clear READMEs, setup steps, and API endpoint notes.' },
    ],
    learningPrerequisites: [
      'Basic computer literacy (folders, terminal commands, browser usage).',
      'Willingness to debug step-by-step instead of guessing.',
      'Start with HTML and CSS before JavaScript, and learn JavaScript before React or Node.js.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Recruiters typically expect beginners to build clean responsive pages, write basic REST CRUD APIs, use Git comfortably, and explain one or two deployed personal projects clearly.',
    portfolioExpectations:
      'Include 2–3 working full-stack projects (with live demo links and clean GitHub READMEs) showing authentication, database persistence, form validation, and error handling.',
    commonMistakes: [
      { mistake: 'Jumping straight into React before understanding JavaScript fundamentals.', fix: 'Master arrays, objects, DOM events, and async/await first.' },
      { mistake: 'Only following video tutorials without building anything independently.', fix: 'Modify every tutorial project or build a small original campus utility from scratch.' },
      { mistake: 'Committing .env secrets or ignoring mobile layouts.', fix: 'Always use .gitignore and test screens at 375px mobile width.' },
    ],
    industriesAndCompanies: [
      'SaaS startups and B2B software companies',
      'E-commerce, EdTech, and FinTech product teams',
      'Digital agencies and IT consulting firms',
      'Internal engineering teams across healthcare, logistics, and media',
    ],
    faqs: [
      { q: 'Should I learn frontend or backend first?', a: 'Start with HTML, CSS, and JavaScript (frontend basics) so you can see immediate visual results, then add Node.js, Express, and SQL.' },
      { q: 'Do I need both PostgreSQL and MongoDB?', a: 'Learn SQL and PostgreSQL thoroughly first; relational modeling applies almost everywhere. MongoDB is optional unless a project calls for document storage.' },
    ],
  },

  'frontend-developer': {
    overview: {
      whatIsJob:
        'A Frontend Developer specializes in everything users see and interact with inside a web browser.',
      whatTheyDo:
        'They translate visual designs into accessible, responsive, interactive interfaces using HTML, CSS, TypeScript, and frameworks like React.',
      whyItExists:
        'Even the smartest backend fails if users find the interface slow, confusing, or broken on phones. Frontend engineers turn complex capabilities into effortless experiences.',
      problemsSolved:
        'Making web apps fast, intuitive, accessible to keyboard/screen-reader users, and visually consistent across desktop and mobile.',
    },
    dailyResponsibilities: [
      'Implement reusable UI components, forms, modals, and responsive grids.',
      'Connect screens to REST/GraphQL APIs with loading, empty, and error states.',
      'Debug CSS layout issues, browser console errors, and accessibility contrast.',
      'Optimize page load speed and bundle sizes.',
    ],
    nonTechnicalSkills: [
      { skill: 'Visual Empathy', detail: 'Noticing spacing, alignment, and confusing user flows.' },
      { skill: 'Communication', detail: 'Collaborating closely with UI/UX designers and backend API authors.' },
      { skill: 'Attention to Detail', detail: 'Handling edge cases like long names, slow networks, and small phone screens.' },
      { skill: 'Documentation', detail: 'Documenting reusable component props and usage patterns.' },
      { skill: 'Critical Thinking', detail: 'Balancing rich animations with snappy performance.' },
    ],
    learningPrerequisites: [
      'Basic familiarity with using a browser and text editor.',
      'Learn semantic HTML and CSS Flexbox/Grid before touching Tailwind or React.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Strong command of HTML/CSS layouts, JavaScript ES6+, React hooks, API integration, and clean responsive design.',
    portfolioExpectations:
      '2–3 live deployed interactive web apps (not just static clone pages) demonstrating real API fetching, search/filtering, form validation, and mobile responsiveness.',
    commonMistakes: [
      { mistake: 'Relying only on CSS frameworks without learning Flexbox and Grid.', fix: 'Build 2 layouts in pure CSS first so Tailwind feels effortless.' },
      { mistake: 'Forgetting loading and error states when fetching APIs.', fix: 'Always design for empty, loading, and failed network responses.' },
    ],
    industriesAndCompanies: [
      'Consumer web apps, SaaS platforms, and design-led startups',
      'Media, gaming portals, and EdTech interactive platforms',
      'Design systems and developer-tool companies',
    ],
    faqs: [
      { q: 'Is TypeScript mandatory for beginners?', a: 'Start with plain JavaScript first, then adopt TypeScript once you are comfortable with functions, arrays, and objects.' },
      { q: 'Do Frontend Developers need DSA?', a: 'Basic arrays, objects, trees (DOM is a tree!), and problem solving are helpful for many internship coding screens.' },
    ],
  },

  'backend-developer': {
    overview: {
      whatIsJob:
        'A Backend Developer builds the server-side logic, APIs, security layers, and databases that power applications behind the scenes.',
      whatTheyDo:
        'They design database tables, write API endpoints, protect authentication, handle background jobs, and ensure systems stay reliable under load.',
      whyItExists:
        'Client apps cannot safely hold business rules, secret keys, or shared data. Backend systems enforce trust, speed, and data integrity.',
      problemsSolved:
        'Preventing unauthorized access, keeping queries fast as data grows, and reliably processing user requests and integrations.',
    },
    dailyResponsibilities: [
      'Design REST endpoints with strict schema validation and clear HTTP status codes.',
      'Model relational database tables, foreign keys, and indexes.',
      'Write authentication/authorization guards and automated API tests.',
      'Investigate server logs, latency bottlenecks, and failed requests.',
    ],
    nonTechnicalSkills: [
      { skill: 'Systems Thinking', detail: 'Tracing how requests flow across clients, APIs, caches, and databases.' },
      { skill: 'Communication', detail: 'Writing clear API specifications for frontend and mobile teammates.' },
      { skill: 'Problem Solving', detail: 'Reproducing bugs from logs and isolating race conditions.' },
      { skill: 'Documentation', detail: 'Maintaining endpoint examples and environment setup instructions.' },
      { skill: 'Team Collaboration', detail: 'Reviewing database changes safely with peers.' },
    ],
    learningPrerequisites: [
      'Basic programming fundamentals in at least one language (JavaScript/Node.js, Python, or Java).',
      'Comfort using the command line and understanding basic HTTP requests.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Clean REST API design, SQL joins and normalization, password hashing/JWT concepts, Git hygiene, and foundational DSA.',
    portfolioExpectations:
      '2 well-documented backend services with README API docs, automated tests, database schema diagrams, and deployed live endpoints.',
    commonMistakes: [
      { mistake: 'Skipping SQL fundamentals and relying solely on ORMs.', fix: 'Practice raw SELECT, JOIN, GROUP BY, and indexing first.' },
      { mistake: 'Returning raw server stack traces or storing plain-text passwords.', fix: 'Always hash passwords with salt and sanitize error messages.' },
    ],
    industriesAndCompanies: [
      'FinTech, payment platforms, and enterprise SaaS',
      'E-commerce, logistics, and cloud infrastructure providers',
      'API-first developer platforms',
    ],
    faqs: [
      { q: 'Which backend language is best for beginners?', a: 'Node.js/Express is great if you already know JavaScript; Python (FastAPI/Django) and Java (Spring Boot) are also widely used.' },
    ],
  },

  'ai-ml-engineer': {
    overview: {
      whatIsJob:
        'An AI/ML Engineer builds, evaluates, and integrates machine learning models and intelligent AI pipelines into real software products.',
      whatTheyDo:
        'They clean datasets, train predictive models or fine-tune neural/LLM pipelines, measure accuracy rigorously, and wrap models into APIs.',
      whyItExists:
        'Traditional if-else code cannot easily recognize speech, summarize messy documents, or forecast complex patterns from historical data.',
      problemsSolved:
        'Automating pattern recognition, recommendation systems, anomaly detection, and grounded natural-language assistants.',
    },
    dailyResponsibilities: [
      'Clean raw datasets and engineer meaningful numerical or text features.',
      'Run controlled training experiments and compare evaluation metrics.',
      'Diagnose overfitting, data leakage, and edge-case model failures.',
      'Expose trained models cleanly behind FastAPI/REST endpoints.',
    ],
    nonTechnicalSkills: [
      { skill: 'Scientific Rigor', detail: 'Testing hypotheses carefully instead of cherry-picking lucky runs.' },
      { skill: 'Communication', detail: 'Explaining model limitations and error trade-offs clearly.' },
      { skill: 'Critical Thinking', detail: 'Spotting data leakage or biased training sets early.' },
      { skill: 'Documentation', detail: 'Recording dataset versions, metrics, and experiment parameters.' },
      { skill: 'Team Collaboration', detail: 'Working with backend and product engineers to ship models safely.' },
    ],
    learningPrerequisites: [
      'Solid Python programming basics (functions, lists, dictionaries, loops).',
      'High-school algebra and basic probability intuition before jumping into deep learning.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Strong Python, Pandas/NumPy, classical ML (scikit-learn) with proper train/test validation, plus basic understanding of neural networks or NLP.',
    portfolioExpectations:
      '2–3 reproducible ML/AI projects showing clean data prep, baseline comparisons, honest error analysis, and ideally a live API or web demo.',
    commonMistakes: [
      { mistake: 'Jumping straight to LLMs/PyTorch without learning classical ML and validation splits.', fix: 'Master scikit-learn baselines and cross-validation first.' },
      { mistake: 'Evaluating only accuracy on imbalanced datasets.', fix: 'Always inspect precision, recall, F1, or ROC-AUC.' },
    ],
    industriesAndCompanies: [
      'AI-native startups and research labs',
      'Search, e-commerce, healthcare imaging, and EdTech companies',
      'Enterprise automation and robotics teams',
    ],
    faqs: [
      { q: 'Do I need a PhD to become an AI/ML Engineer?', a: 'No. Research scientist roles often ask for graduate degrees, while applied ML engineering internships focus heavily on Python, solid ML fundamentals, and clean software engineering.' },
    ],
  },

  'data-analyst': {
    overview: {
      whatIsJob:
        'A Data Analyst turns messy operational data into clear charts, metrics, and actionable business insights.',
      whatTheyDo:
        'They extract records with SQL, clean spreadsheets or Python dataframes, spot trends, build dashboards, and answer stakeholder questions.',
      whyItExists:
        'Organizations collect huge volumes of clicks, sales, and logs, but leaders need trustworthy answers to decide what to improve next.',
      problemsSolved:
        'Identifying why user retention dropped, which courses or products perform best, and where operational bottlenecks occur.',
    },
    dailyResponsibilities: [
      'Write SQL queries with joins, aggregations, and window functions.',
      'Clean missing values, duplicates, and inconsistent date formats.',
      'Build interactive Power BI, Tableau, or chart dashboards.',
      'Summarize findings in clear 1-page stakeholder memos.',
    ],
    nonTechnicalSkills: [
      { skill: 'Business Storytelling', detail: 'Translating numbers into plain-English recommendations.' },
      { skill: 'Curiosity', detail: 'Asking why a metric spiked rather than stopping at the first chart.' },
      { skill: 'Communication', detail: 'Confirming what question the team actually needs answered.' },
      { skill: 'Critical Thinking', detail: 'Distinguishing correlation from causation.' },
      { skill: 'Documentation', detail: 'Defining metric formulas consistently so dashboards match.' },
    ],
    learningPrerequisites: [
      'Comfortable with basic math percentages, averages, and spreadsheets.',
      'No prior coding experience required—SQL and Excel are great starting points.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Fluency in SQL joins/aggregations, spreadsheet pivot tables, clean visual storytelling, and beginner Python/Pandas awareness.',
    portfolioExpectations:
      '2–3 well-documented case studies (SQL queries + clean charts + clear written insights) hosted on GitHub or interactive BI links.',
    commonMistakes: [
      { mistake: 'Cramming 10 cluttered pie charts onto one dashboard.', fix: 'Use clear bar/line charts and highlight 2–3 key takeaways.' },
      { mistake: 'Ignoring data quality checks before calculating KPIs.', fix: 'Always check row counts, nulls, and duplicate IDs first.' },
    ],
    industriesAndCompanies: [
      'E-commerce, FinTech, healthcare, and supply-chain firms',
      'Consulting companies and product analytics teams',
      'EdTech, SaaS, and marketing operations',
    ],
    faqs: [
      { q: 'Data Analyst vs Data Scientist — which is better for beginners?', a: 'Data Analyst is much faster to enter in 1st or 2nd year because it centers on SQL, spreadsheets, and visualization before heavy machine learning.' },
    ],
  },

  'data-scientist': {
    overview: {
      whatIsJob:
        'A Data Scientist uses statistics, experimentation, and predictive modeling to solve complex product and research questions.',
      whatTheyDo:
        'They design A/B tests, build forecasting or churn models, interpret uncertainty rigorously, and guide product strategy with data.',
      whyItExists:
        'Descriptive dashboards tell you what happened; Data Scientists help teams understand why it happened and what will likely happen next.',
      problemsSolved:
        'Measuring whether a new feature truly improved retention, forecasting demand, and personalizing recommendations.',
    },
    dailyResponsibilities: [
      'Extract large feature datasets with SQL and explore distributions in Python.',
      'Design and evaluate A/B experiments and statistical significance.',
      'Train and interpret predictive regression, classification, or time-series models.',
      'Present trade-offs and confidence intervals to product teams.',
    ],
    nonTechnicalSkills: [
      { skill: 'Analytical Rigor', detail: 'Questioning assumptions and checking for selection bias.' },
      { skill: 'Communication', detail: 'Explaining statistical confidence without overwhelming non-technical peers.' },
      { skill: 'Problem Framing', detail: 'Turning vague business goals into measurable hypotheses.' },
      { skill: 'Collaboration', detail: 'Working closely with product managers and data engineers.' },
      { skill: 'Documentation', detail: 'Keeping notebooks reproducible and clearly narrated.' },
    ],
    learningPrerequisites: [
      'Python basics, SQL querying, and comfort with college-level probability and statistics.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Strong Python/Pandas, SQL, hypothesis testing & A/B concepts, and classical ML modeling with clear metric interpretation.',
    portfolioExpectations:
      'End-to-end statistical/ML case studies demonstrating clean EDA, hypothesis testing, leakage-free modeling, and actionable insights.',
    commonMistakes: [
      { mistake: 'Running complex models without establishing a simple baseline.', fix: 'Always compare against a simple heuristic or linear model first.' },
      { mistake: 'Leaking future test-set data into feature scaling or averages.', fix: 'Split train/test before computing any transformations.' },
    ],
    industriesAndCompanies: [
      'Tech product companies, streaming & social platforms',
      'Financial risk, insurance, and e-commerce pricing teams',
      'Healthcare and biotech analytics organizations',
    ],
    faqs: [
      { q: 'Should I learn Data Analysis before Data Science?', a: 'Yes, SQL and exploratory data analysis are the core foundation of Data Science.' },
    ],
  },

  'cybersecurity-analyst': {
    overview: {
      whatIsJob:
        'A Cybersecurity Analyst defends networks, applications, and user accounts from unauthorized access, misconfigurations, and attacks.',
      whatTheyDo:
        'They monitor security logs, test web apps for common vulnerabilities, harden Linux/cloud systems, and document clear security fixes.',
      whyItExists:
        'Every digital service handles sensitive user data; security analysts proactively find weaknesses before attackers exploit them.',
      problemsSolved:
        'Stopping credential stuffing, patching SQL injection or XSS flaws, detecting suspicious network traffic, and enforcing least-privilege access.',
    },
    dailyResponsibilities: [
      'Analyze authentication logs, firewall alerts, and packet captures.',
      'Test internal apps against the OWASP Top 10 checklist.',
      'Audit IAM permissions, HTTPS headers, and exposed secrets.',
      'Write clear vulnerability reports with step-by-step remediation.',
    ],
    nonTechnicalSkills: [
      { skill: 'Ethical Integrity', detail: 'Testing only authorized systems and protecting confidential data.' },
      { skill: 'Clear Report Writing', detail: 'Helping developers understand exactly why a bug matters and how to fix it.' },
      { skill: 'Investigative Mindset', detail: 'Connecting subtle clues across multiple system logs.' },
      { skill: 'Calm Under Pressure', detail: 'Following structured incident response steps cleanly.' },
      { skill: 'Collaboration', detail: 'Partnering constructively with engineering teams rather than blocking them.' },
    ],
    learningPrerequisites: [
      'Curiosity about how the internet works; start with Networking (TCP/IP, HTTP) and Linux CLI basics.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Solid networking & Linux fundamentals, understanding of OWASP Top 10 vulnerabilities, hands-on TryHackMe/PortSwigger labs, and basic Python/Bash scripting.',
    portfolioExpectations:
      'Authorized lab writeups, small defensive security tools (header scanner, log analyzer), and documented remediation examples.',
    commonMistakes: [
      { mistake: 'Memorizing hacking tools without understanding TCP/IP, HTTP, or Linux permissions.', fix: 'Learn how protocols work underneath first.' },
      { mistake: 'Testing websites without explicit authorization.', fix: 'Practice strictly on legal labs like TryHackMe, PortSwigger, or local OWASP Juice Shop.' },
    ],
    industriesAndCompanies: [
      'Managed Security Service Providers (MSSPs) and SOC teams',
      'Banks, FinTech, healthcare, and cloud SaaS providers',
      'Cybersecurity consulting and auditing firms',
    ],
    faqs: [
      { q: 'Do I need to be an expert coder for Cybersecurity?', a: 'You do not need to build large apps right away, but reading code and writing small Python/Bash scripts is essential.' },
    ],
  },

  'ui-ux-designer': {
    overview: {
      whatIsJob:
        'A UI/UX Designer shapes how digital products feel, flow, and look so users can accomplish tasks clearly and pleasantly.',
      whatTheyDo:
        'They research user pain points, map user flows, sketch wireframes, craft accessible interfaces in Figma, and test prototypes with real people.',
      whyItExists:
        'Software fails when users get lost or frustrated. Designers solve usability and clarity problems before engineers spend weeks coding.',
      problemsSolved:
        'Simplifying confusing onboarding flows, reducing user errors, and creating cohesive design systems across web and mobile.',
    },
    dailyResponsibilities: [
      'Interview users or review feedback to pinpoint workflow friction.',
      'Build wireframes, Auto Layout Figma screens, and interactive prototypes.',
      'Check typography hierarchy, spacing consistency, and WCAG color contrast.',
      'Handoff specs cleanly to frontend developers.',
    ],
    nonTechnicalSkills: [
      { skill: 'User Empathy', detail: 'Listening without defensiveness when users struggle with a design.' },
      { skill: 'Storytelling', detail: 'Explaining design decisions backed by user needs and constraints.' },
      { skill: 'Visual Observation', detail: 'Noticing alignment, spacing, and hierarchy details.' },
      { skill: 'Collaboration', detail: 'Working hand-in-hand with developers and product managers.' },
      { skill: 'Critical Thinking', detail: 'Choosing clarity over decorative clutter.' },
    ],
    learningPrerequisites: [
      'No coding required to begin; curiosity about why certain apps feel easy to use and others feel frustrating.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Strong Figma proficiency (Auto Layout, components), understanding of accessibility contrast, and 2 thoughtful UX case studies showing process—not just pretty screenshots.',
    portfolioExpectations:
      '2–3 case studies explaining the problem, user research, wireframes, iterations, and final clickable prototype.',
    commonMistakes: [
      { mistake: 'Showing only Dribbble-style final mockups without explaining the user problem.', fix: 'Document your research, trade-offs, and iterations.' },
      { mistake: 'Using tiny low-contrast text that fails accessibility.', fix: 'Verify WCAG AA contrast ratios on every component.' },
    ],
    industriesAndCompanies: [
      'SaaS and consumer mobile app companies',
      'Product design studios and digital consultancies',
      'FinTech, EdTech, and healthcare product teams',
    ],
    faqs: [
      { q: 'Should UI/UX designers learn HTML and CSS?', a: 'Basic HTML/CSS literacy is optional but helps tremendously during developer handoff.' },
    ],
  },

  'cloud-engineer': {
    overview: {
      whatIsJob:
        'A Cloud Engineer designs, configures, and maintains the virtual servers, networks, storage, and permissions that keep modern apps running online.',
      whatTheyDo:
        'They set up cloud networks (VPCs), configure IAM access rules, deploy containers/serverless functions, and monitor reliability and cloud costs.',
      whyItExists:
        'Companies rent elastic infrastructure on AWS, Azure, or GCP instead of buying physical servers, requiring engineers who can configure it safely.',
      problemsSolved:
        'Making apps globally reachable over HTTPS, isolating private databases from the internet, and scaling compute reliably without surprise bills.',
    },
    dailyResponsibilities: [
      'Configure IAM roles, VPC subnets, DNS records, and TLS certificates.',
      'Deploy containerized or serverless services and inspect cloud logs.',
      'Write Infrastructure as Code templates (Terraform) for repeatable setups.',
      'Set billing alarms and troubleshoot connectivity or permission errors.',
    ],
    nonTechnicalSkills: [
      { skill: 'Security Awareness', detail: 'Applying least-privilege access by default.' },
      { skill: 'Structured Troubleshooting', detail: 'Tracing DNS, firewall, and IAM layers methodically.' },
      { skill: 'Cost Discipline', detail: 'Cleaning up unused resources and sizing instances responsibly.' },
      { skill: 'Documentation', detail: 'Drawing clear architecture diagrams and runbooks.' },
      { skill: 'Collaboration', detail: 'Helping app developers deploy safely without bottlenecks.' },
    ],
    learningPrerequisites: [
      'Basic Linux command-line familiarity and foundational networking (IP addresses, ports, HTTP, DNS).',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Solid Linux and networking basics, IAM least-privilege concepts, Docker familiarity, and hands-on deployment of at least one cloud architecture.',
    portfolioExpectations:
      '2 documented cloud projects with architecture diagrams, Terraform/scripted configs, and cost/security notes on GitHub.',
    commonMistakes: [
      { mistake: 'Using root cloud credentials or leaving database ports open to 0.0.0.0/0.', fix: 'Create scoped IAM users and private security groups.' },
      { mistake: 'Forgetting cloud billing alerts during free-tier experiments.', fix: 'Set a $5 billing alert on day one.' },
    ],
    industriesAndCompanies: [
      'Cloud-native SaaS and enterprise IT departments',
      'Cloud consultancies and MSPs',
      'FinTech, media streaming, and global e-commerce',
    ],
    faqs: [
      { q: 'Which cloud provider should beginners pick first?', a: 'Pick one (AWS is the most widely requested in internships) and learn core concepts—compute, storage, VPC, IAM—which transfer cleanly to GCP and Azure.' },
    ],
  },

  'devops-engineer': {
    overview: {
      whatIsJob:
        'A DevOps Engineer automates how software is tested, packaged, released, and monitored in production.',
      whatTheyDo:
        'They build CI/CD pipelines, containerize apps with Docker, orchestrate deployments with Kubernetes, and set up metrics and alerts.',
      whyItExists:
        'Manual deployments are slow and error-prone. DevOps culture and tooling let teams ship updates safely dozens of times a day.',
      problemsSolved:
        'Eliminating "works on my machine" bugs, catching broken tests automatically before merge, and recovering quickly when services degrade.',
    },
    dailyResponsibilities: [
      'Maintain GitHub Actions / CI pipelines for automated tests and Docker builds.',
      'Configure Nginx reverse proxies, Kubernetes manifests, and env secrets.',
      'Build Prometheus/Grafana dashboards tracking latency and error rates.',
      'Write Bash/Python automation scripts for infrastructure tasks.',
    ],
    nonTechnicalSkills: [
      { skill: 'Automation Mindset', detail: 'Turning fragile manual checklists into repeatable scripts.' },
      { skill: 'Calm Incident Triage', detail: 'Reading logs and restoring service quickly before digging into root causes.' },
      { skill: 'Cross-Team Empathy', detail: 'Making developer workflows faster and safer.' },
      { skill: 'Documentation', detail: 'Writing crisp deployment runbooks and postmortems.' },
      { skill: 'Systems Thinking', detail: 'Understanding how code, containers, OS, and networks interact.' },
    ],
    learningPrerequisites: [
      'Linux CLI comfort, Git workflows, and experience building or running at least one simple web API.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Linux & Bash fluency, Git branching, Docker & Compose, CI/CD pipelines (GitHub Actions), and foundational networking/observability.',
    portfolioExpectations:
      'Repos showcasing multi-container Docker Compose stacks, automated CI/CD workflows, and monitoring/Kubernetes practice setups.',
    commonMistakes: [
      { mistake: 'Jumping straight to Kubernetes before understanding Linux processes, ports, and Docker.', fix: 'Master Linux + Docker + Nginx first.' },
    ],
    industriesAndCompanies: [
      'Software product companies of all sizes',
      'Cloud platforms, FinTech, and high-traffic consumer apps',
      'Platform engineering and SRE organizations',
    ],
    faqs: [
      { q: 'Can a 1st or 2nd year student target DevOps?', a: 'Yes! Start by building a simple web app and automating its tests, Docker image, and deployment with GitHub Actions.' },
    ],
  },

  'android-developer': {
    overview: {
      whatIsJob:
        'An Android Developer builds native mobile applications for billions of Android phones and tablets.',
      whatTheyDo:
        'They write Kotlin code, build declarative Material 3 interfaces with Jetpack Compose, connect REST APIs, and store offline data safely.',
      whyItExists:
        'Mobile apps need smooth animations, offline support, battery efficiency, and hardware integration that native Android tools deliver best.',
      problemsSolved:
        'Creating responsive, offline-capable mobile experiences for campus utilities, fintech, health, commerce, and messaging.',
    },
    dailyResponsibilities: [
      'Build screens and state flows using Kotlin and Jetpack Compose.',
      'Fetch JSON data via Retrofit/Coroutines and cache locally with Room.',
      'Debug lifecycle crashes, layout glitches, and memory usage in Android Studio.',
      'Write ViewModel unit tests and collaborate on API formats.',
    ],
    nonTechnicalSkills: [
      { skill: 'Mobile UX Sense', detail: 'Designing thumb-friendly touch targets and forgiving offline states.' },
      { skill: 'Debugging Patience', detail: 'Reading Logcat traces and lifecycle state transitions.' },
      { skill: 'Communication', detail: 'Coordinating with backend engineers and UI designers.' },
      { skill: 'Documentation', detail: 'Writing clear app setup and APK testing notes.' },
      { skill: 'Critical Thinking', detail: 'Avoiding unnecessary battery or network drain.' },
    ],
    learningPrerequisites: [
      'Basic programming concepts (variables, loops, classes); Kotlin is beginner-friendly and modern.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Kotlin fundamentals, Jetpack Compose UI, MVVM state management, Retrofit networking, Room local storage, and Git.',
    portfolioExpectations:
      '2–3 clean Kotlin/Compose apps on GitHub with APK releases, architecture diagrams, and screen recordings/GIFs in READMEs.',
    commonMistakes: [
      { mistake: 'Learning outdated XML-only tutorials without touching Jetpack Compose and Coroutines.', fix: 'Follow official Android Basics with Compose.' },
    ],
    industriesAndCompanies: [
      'Consumer mobile startups, FinTech, and delivery platforms',
      'EdTech, media, and hardware/IoT companion app teams',
    ],
    faqs: [
      { q: 'Should I learn Kotlin or Java for Android?', a: 'Learn Kotlin—it is Google’s official recommended language for modern Android development.' },
    ],
  },

  'software-development-engineer': {
    overview: {
      whatIsJob:
        'A Software Development Engineer (SDE) designs, writes, tests, and maintains reliable software systems across backend, product, or platform teams.',
      whatTheyDo:
        'They solve algorithmic and architectural problems, write clean modular object-oriented code, review peer code, and build scalable features.',
      whyItExists:
        'Generalist engineering roles require strong problem-solving fundamentals and CS depth so engineers can adapt across languages and systems.',
      problemsSolved:
        'Designing fast data processing pipelines, reliable business workflows, developer tools, and high-scale web services.',
    },
    dailyResponsibilities: [
      'Break product requirements into clean modular classes, APIs, and tests.',
      'Optimize slow algorithms or SQL queries using data structures and indexing.',
      'Debug edge cases and write unit/integration tests.',
      'Participate in code reviews and technical design discussions.',
    ],
    nonTechnicalSkills: [
      { skill: 'Analytical Thinking', detail: 'Clarifying edge cases and complexity before writing code.' },
      { skill: 'Communication', detail: 'Explaining trade-offs clearly in interviews and design docs.' },
      { skill: 'Ownership', detail: 'Testing your own code thoroughly before asking others to review.' },
      { skill: 'Collaboration', detail: 'Receiving and giving respectful, concrete code feedback.' },
      { skill: 'Documentation', detail: 'Writing concise technical specs and comments explaining why.' },
    ],
    learningPrerequisites: [
      'Start with one core language (Java, C++, or Python) and build strong problem-solving habits.',
    ],
    careerProgression: PROGRESSION_DEFAULT,
    internshipExpectations:
      'Solid Data Structures & Algorithms, OOP design, DBMS/SQL, OS & Networks fundamentals, Git, and 1–2 clean engineering projects.',
    portfolioExpectations:
      'Projects showcasing clean OOP structure, algorithmic thinking, automated tests, and clear design documentation.',
    commonMistakes: [
      { mistake: 'Grinding 400 random coding problems by memorizing answers without understanding patterns.', fix: 'Learn core patterns (sliding window, hashing, BFS/DFS, DP) deeply and build real projects too.' },
    ],
    industriesAndCompanies: [
      'Big Tech, product startups, and enterprise software companies',
      'FinTech, developer infrastructure, and cloud providers',
    ],
    faqs: [
      { q: 'Is DSA enough without projects?', a: 'No—DSA helps pass online coding screens, while projects and CS fundamentals help you stand out and succeed in interviews and on the job.' },
    ],
  },
};
