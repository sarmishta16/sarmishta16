const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const topbar = document.querySelector(".topbar");

navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

const updateTopbar = () => {
  topbar.classList.toggle("scrolled", window.scrollY > 8);
};

updateTopbar();
window.addEventListener("scroll", updateTopbar, { passive: true });

const revealTargets = document.querySelectorAll(
  ".timeline-card, .case-card, .toolkit-panel, .career-card, .glass-card, .contact-card"
);

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealTargets.forEach((target) => observer.observe(target));
} else {
  revealTargets.forEach((target) => target.classList.add("revealed"));
}

/* ==========================================================================
   Ask Sarmishta AI
   A resume grounded assistant that runs fully in the browser.
   It scores every topic against the question, answers the best match
   (or blends two close matches), adds useful links, and offers follow ups.
   ========================================================================== */

// Grab the elements the assistant uses
const aiPanel = document.querySelector(".ai-panel"); // the chat window
const aiOpenButtons = document.querySelectorAll("[data-ai-open]"); // every button that opens the chat
const aiCloseButton = document.querySelector("[data-ai-close]"); // the close (×) button
const aiMessages = document.querySelector("[data-ai-messages]"); // the scrolling message list
const aiForm = document.querySelector("[data-ai-form]"); // the question form
const aiInput = document.querySelector("#ai-question"); // the text box
const aiSuggestions = document.querySelector(".ai-suggestions"); // the chip row under the messages
const heroPromptButtons = document.querySelectorAll("[data-ai-prompt]"); // quick prompt buttons in the hero
const aiResetButton = document.querySelector("[data-ai-reset]"); // the "new chat" button

// Shared links used in answers
const RESUME_URL = "./Sarmishta-Aratikatla-Resume.pdf?v=2026-12-25"; // current resume file
const LINKEDIN_URL = "https://www.linkedin.com/in/sarmishta-aratikatla-13223a213/"; // LinkedIn profile
const EMAIL = "sarmishtaaratikatla@gmail.com"; // contact email
const GITHUB_URL = "https://github.com/sarmishta16"; // GitHub profile

// Reusable link objects so answers stay short to write
const L = {
  resume: { text: "View resume", href: RESUME_URL }, // resume link
  linkedin: { text: "LinkedIn", href: LINKEDIN_URL }, // LinkedIn link
  email: { text: "Email Sarmishta", href: `mailto:${EMAIL}` }, // email link
  github: { text: "GitHub", href: GITHUB_URL }, // GitHub profile link
  experience: { text: "Experience section", href: "#experience" }, // jump to experience
  projects: { text: "Projects section", href: "#projects" }, // jump to projects
  skills: { text: "Skills section", href: "#skills" }, // jump to skills
  credentials: { text: "Credentials section", href: "#credentials" }, // jump to credentials
  ethRepo: { text: "Smart contract repo", href: "https://github.com/sarmishta16/Eth_Solidity-Smart-Contract" }, // project repo
  ctiRepo: { text: "Threat intel repo", href: "https://github.com/sarmishta16/Mini-Threat-Intel-Harvester" }, // project repo
  gamePlay: { text: "Play CISO for a Day", href: "./ciso-for-a-day/" }, // playable game
  phishRepo: { text: "Phishing detector repo", href: "https://github.com/sarmishta16/IR-Project" }, // project repo
};

/* --------------------------------------------------------------------------
   Knowledge base
   id:        unique topic name
   chip:      short label used when this topic is offered as a follow up
   ask:       the question sent when the chip is clicked
   phrases:   multi word matches (strong signal, worth 3 points each)
   words:     single word matches (worth 2 points each)
   text:      the answer paragraphs
   bullets:   optional list shown under the answer
   links:     optional buttons shown under the answer
   next:      follow up topic ids offered after this answer
   -------------------------------------------------------------------------- */
const topics = [
  {
    id: "greeting", // hello and similar
    chip: "Say hi", // chip label
    ask: "Hi!", // chip question
    phrases: ["good morning", "good afternoon", "good evening", "whats up"], // greeting phrases
    words: ["hi", "hello", "hey", "hiya", "greetings", "yo"], // greeting words
    text: ["Hi! I can answer questions about Sarmishta's background, from her Bloomberg internship to her GRC skills and projects. What would you like to know?"], // reply
    next: ["summary", "bloomberg", "roles", "contact"], // suggested next topics
  },
  {
    id: "thanks", // thank you replies
    chip: "Thanks", // chip label
    ask: "Thanks!", // chip question
    phrases: ["thank you", "thanks a lot", "appreciate it"], // thanks phrases
    words: ["thanks", "thx", "ty", "cheers", "great", "awesome", "perfect"], // thanks words
    text: ["You're welcome! If you'd like to talk with Sarmishta directly, her email and LinkedIn are below."], // reply
    links: [L.email, L.linkedin, L.resume], // contact links
    next: ["contact", "roles", "strengths"], // suggested next topics
  },
  {
    id: "summary", // who is she
    generic: true, // broad topic, loses ties to specific ones
    chip: "Quick summary", // chip label
    ask: "Give me a quick summary of Sarmishta.", // chip question
    phrases: ["who is", "quick summary", "elevator pitch", "in short", "tell me about her", "tell me about sarmishta"], // summary phrases
    words: ["summary", "about", "profile", "background", "introduce", "introduction", "overview"], // summary words
    text: [
      "Sarmishta Aratikatla is a cybersecurity graduate student at NYIT in New York (MS Cybersecurity, 3.8 GPA) who most recently worked as a Business Information Security Intern on Bloomberg's CISO team supporting Finance.", // line 1
      "Her focus is where security meets finance: GRC, regulatory compliance, security risk assessment, and data driven human risk analytics. She also brings hands on SIEM work from Mashreq Bank and project work in blockchain security and threat intelligence.", // line 2
    ],
    links: [L.resume, L.linkedin], // useful links
    next: ["bloomberg", "roles", "strengths", "skills"], // suggested next topics
  },
  {
    id: "bloomberg", // Bloomberg internship
    chip: "Bloomberg internship", // chip label
    ask: "What did she do at Bloomberg?", // chip question
    phrases: ["business information security", "ciso team", "at bloomberg", "bloomberg lp"], // Bloomberg phrases
    words: ["bloomberg", "ciso", "biso"], // Bloomberg words
    text: [
      "From June to August 2026, Sarmishta was a Business Information Security Intern on Bloomberg's CISO team, embedded with the Finance department in New York.", // overview
      "Her two main pieces of work:", // lead in to bullets
    ],
    bullets: [
      "Microsoft 365 migration risk assessment: evaluated access controls, data protection, and regulatory compliance gaps in moving the firm's secure finance environment to Microsoft 365, measured against NIST and internal policy, and delivered risk based governance and mitigation recommendations to CISO leadership.", // project 1
      "Phishing simulation analytics dashboard: built an interactive dashboard over large data sets with a resilience ratio and a composite human risk score, which surfaced a previously untracked group of non responding employees for leadership.", // project 2
    ],
    links: [L.experience, L.resume], // useful links
    next: ["m365", "phishing", "grc", "roles"], // suggested next topics
  },
  {
    id: "m365", // Microsoft 365 migration assessment
    chip: "M365 risk assessment", // chip label
    ask: "Tell me about the Microsoft 365 migration risk assessment.", // chip question
    phrases: ["microsoft 365", "office 365", "cloud migration", "migration risk", "risk assessment at bloomberg"], // M365 phrases
    words: ["m365", "o365", "migration", "migrating", "sharepoint", "teams", "onedrive"], // M365 words
    text: [
      "At Bloomberg, Sarmishta assessed the security risks of migrating the firm's secure finance environment to Microsoft 365.", // what
      "She evaluated access controls, data protection, and regulatory compliance gaps against NIST and internal policy, partnered cross functionally, and turned the findings into risk based governance and mitigation recommendations for CISO leadership.", // how
      "It is a good example of the work she wants to keep doing: translating a technical change into business risk that leadership can act on.", // why it matters
    ],
    links: [L.experience], // useful links
    next: ["phishing", "grc", "frameworks"], // suggested next topics
  },
  {
    id: "phishing", // phishing dashboard
    chip: "Phishing dashboard", // chip label
    ask: "Tell me about the phishing simulation dashboard.", // chip question
    phrases: ["phishing simulation", "human risk", "risk score", "resilience ratio", "security awareness"], // dashboard phrases
    words: ["phishing", "dashboard", "dashboards", "awareness", "simulation", "qlik"], // dashboard words
    text: [
      "Sarmishta built an interactive phishing simulation analytics dashboard for Bloomberg's CISO team, analyzing large data sets from phishing campaigns.", // what
      "It tracks a resilience ratio and a composite human risk score, supporting ongoing compliance monitoring and oversight.", // metrics
      "The analysis surfaced a previously untracked group of employees who never responded to simulations at all, which became a new focus for leadership.", // result
    ],
    links: [L.experience], // useful links
    next: ["m365", "skills", "strengths"], // suggested next topics
  },
  {
    id: "mashreq", // Mashreq Bank internship
    chip: "Mashreq Bank", // chip label
    ask: "What did she do at Mashreq Bank?", // chip question
    phrases: ["mashreq bank", "bank internship", "banking internship"], // Mashreq phrases
    words: ["mashreq", "bank", "banking", "alerts", "soc"], // Mashreq words
    text: ["From July to September 2022, Sarmishta was a Cybersecurity and Engineering Intern at Mashreq Bank in Dubai, working in a regulated banking environment."], // overview
    bullets: [
      "Worked with the bank's AML and compliance teams to strengthen access controls and data protection around transaction monitoring and customer data systems, supporting BSA/AML and regulatory compliance objectives.", // bullet 1
      "Monitored and analyzed security alerts in SIEM tools, investigated suspicious activity, escalated potential threats, and reduced false positives through alert tuning.", // bullet 2
      "Ran risk assessments and control testing aligned with NIST and ISO 27001, identifying control gaps in access control and data protection.", // bullet 3
    ],
    links: [L.experience], // useful links
    next: ["grc", "fintech", "bloomberg"], // suggested next topics
  },
  {
    id: "techno", // Techno Horizon role
    chip: "Techno Horizon analyst", // chip label
    ask: "What did she do at Techno Horizon?", // chip question
    phrases: ["techno horizon", "cybersecurity analyst", "security analyst", "hospitality technology"], // Techno Horizon phrases
    words: ["techno", "horizon", "hospitality", "iot", "startup", "analyst", "vulnerability", "vulnerabilities", "triage"], // Techno Horizon words
    text: ["From May 2024 to May 2025, Sarmishta was a Cybersecurity Analyst at Techno Horizon in Dubai, owning security monitoring, risk assessment, and data protection for AI and IoT enabled hospitality technology."], // overview
    bullets: [
      "Monitored and triaged security events across client systems, investigating suspicious activity and escalating incidents.", // bullet 1
      "Ran vulnerability and risk assessments on AI and IoT deployments and hardened access control and data protection.", // bullet 1b
      "Secured guest onboarding with role based access control and data protection, improving check in efficiency by 18%.", // bullet 1c
      "Built anomaly detection models on customer behavior and digital transactions, supporting fraud detection and a 20% operational efficiency improvement.", // bullet 2
    ],
    links: [L.experience], // useful links
    next: ["experience", "projects", "strengths"], // suggested next topics
  },
  {
    id: "experience", // all experience
    generic: true, // broad topic, loses ties to specific ones
    chip: "All experience", // chip label
    ask: "What experience does she have?", // chip question
    phrases: ["work experience", "work history", "past roles", "previous roles", "where has she worked", "where did she work"], // experience phrases
    words: ["experience", "worked", "work", "jobs", "employment", "career", "internships", "intern"], // experience words
    text: ["Sarmishta has three roles, most recent first:"], // lead in
    bullets: [
      "Bloomberg LP, New York (Jun to Aug 2026): Business Information Security Intern on the CISO team supporting Finance. Microsoft 365 migration risk assessment and a phishing simulation analytics dashboard.", // role 1
      "Techno Horizon, Dubai (May 2024 to May 2025): Cybersecurity Analyst covering security monitoring, vulnerability and risk assessment, and fraud focused anomaly detection.", // role 2
      "Mashreq Bank, Dubai (Jul to Sep 2022): Cybersecurity and Engineering Intern working with AML and compliance teams, SIEM monitoring, and NIST / ISO 27001 control testing.", // role 3
    ],
    links: [L.experience, L.resume], // useful links
    next: ["bloomberg", "mashreq", "techno"], // suggested next topics
  },
  {
    id: "roles", // target roles
    chip: "Target roles", // chip label
    ask: "What roles is Sarmishta targeting?", // chip question
    phrases: ["looking for", "interested in", "what roles", "target roles", "kind of role", "type of role", "open to", "full time"], // roles phrases
    words: ["role", "roles", "target", "targeting", "position", "positions", "job", "opening", "hire", "hiring"], // roles words
    text: [
      "Sarmishta is looking for full time, early career roles in New York, especially in FinTech and financial services:", // lead in
    ],
    bullets: [
      "GRC Analyst / Governance, Risk and Compliance", // role 1
      "Security Risk Analyst / IT Risk", // role 2
      "Business Information Security (BISO office) Analyst", // role 3
      "Cybersecurity Analyst, with openness to Threat Intelligence, SOC, and security consulting roles", // role 4
    ],
    text2: "Long term, she wants to grow into security strategy and risk leadership, such as a BISO role, at the intersection of finance and technology.", // closing line
    links: [L.email, L.linkedin], // contact links
    next: ["availability", "fintech", "strengths"], // suggested next topics
  },
  {
    id: "availability", // timeline
    chip: "Availability", // chip label
    ask: "When is she available?", // chip question
    phrases: ["start date", "when can she start", "when is she available", "when does she graduate", "graduation date", "notice period"], // timing phrases
    words: ["available", "availability", "start", "graduate", "graduating", "graduation", "timeline", "when"], // timing words
    text: [
      "Sarmishta completes her MS in Cybersecurity coursework at NYIT in December 2026 and is looking for full time roles in New York.", // timing
      "For a specific start date, the best route is to ask her directly.", // pointer
    ],
    links: [L.email, L.linkedin], // contact links
    next: ["roles", "contact", "location"], // suggested next topics
  },
  {
    id: "fintech", // fintech fit
    chip: "FinTech fit", // chip label
    ask: "Why is Sarmishta a fit for FinTech security?", // chip question
    phrases: ["financial services", "why fintech", "fintech security", "finance industry", "fraud prevention"], // fintech phrases
    words: ["fintech", "finance", "financial", "fraud", "payments", "banks", "trading", "crypto", "money"], // fintech words
    text: [
      "FinTech security is where her experience already sits. At Bloomberg she worked on the CISO team supporting Finance; at Mashreq Bank she worked alongside AML and compliance teams on transaction monitoring and customer data systems.", // experience
      "She pairs that with BSA/AML and KYC concepts, DeFi and smart contract risk from her Ethereum project, and a habit of framing security decisions in terms of business and regulatory risk, which is what finance teams need from security.", // skills
    ],
    links: [L.experience], // useful links
    next: ["grc", "bloomberg", "roles"], // suggested next topics
  },
  {
    id: "grc", // GRC and compliance
    chip: "GRC skills", // chip label
    ask: "What are her GRC and compliance skills?", // chip question
    phrases: ["governance risk", "risk and compliance", "regulatory compliance", "control testing", "compliance monitoring", "third party risk", "risk management"], // GRC phrases
    words: ["grc", "compliance", "governance", "regulatory", "audit", "controls", "aml", "kyc", "bsa", "sanctions", "policy", "risk"], // GRC words
    text: ["Her GRC experience is hands on, not just coursework:"], // lead in
    bullets: [
      "Risk assessment and control testing against NIST and ISO 27001 (Mashreq Bank)", // bullet 1
      "Regulatory compliance gap analysis against NIST and internal policy, with risk based governance recommendations for CISO leadership (Bloomberg)", // bullet 2
      "Compliance monitoring and oversight through metrics and dashboards (Bloomberg)", // bullet 3
      "BSA/AML, KYC, sanctions concepts, and transaction monitoring alongside AML teams (Mashreq Bank)", // bullet 4
      "Product risk review, consumer protection, and DeFi / digital asset risk", // bullet 5
    ],
    links: [L.skills], // useful links
    next: ["frameworks", "m365", "fintech"], // suggested next topics
  },
  {
    id: "skills", // tools and tech
    chip: "Tools & tech", // chip label
    ask: "What tools and technologies does she know?", // chip question
    phrases: ["tech stack", "technical skills", "what tools", "programming languages"], // skills phrases
    words: ["skills", "tools", "technology", "technologies", "stack", "splunk", "siem", "python", "sql", "wireshark", "nmap", "nessus", "burp", "snort", "kali", "aws", "azure", "powershell", "bash", "javascript"], // skills words
    text: ["Here is her toolkit:"], // lead in
    bullets: [
      "Security tools: Splunk SIEM, Qlik, Wireshark, Nmap, Nessus, Burp Suite, Snort IDS, Kali Linux", // tools
      "Programming: Python, SQL, JavaScript, Solidity, Bash, PowerShell, REST API integration", // languages
      "Cloud: AWS and Microsoft Azure", // cloud
      "GRC: NIST, ISO 27001, compliance testing and monitoring, risk assessment, BSA/AML and KYC", // grc
    ],
    links: [L.skills], // useful links
    next: ["grc", "projects", "frameworks"], // suggested next topics
  },
  {
    id: "frameworks", // frameworks
    chip: "Frameworks", // chip label
    ask: "Which security frameworks does she know?", // chip question
    phrases: ["iso 27001", "mitre attack", "owasp top 10", "nist csf", "security frameworks"], // framework phrases
    words: ["framework", "frameworks", "nist", "iso", "owasp", "mitre", "standards", "methodology"], // framework words
    text: [
      "She has applied NIST and ISO 27001 in real work: control testing at Mashreq Bank and the Microsoft 365 migration risk assessment at Bloomberg, where findings were measured against NIST and internal policy.", // applied
      "She also works with OWASP Top 10 and MITRE ATT&CK for threat modeling, incident response, and detection thinking.", // also
    ],
    next: ["grc", "m365", "skills"], // suggested next topics
  },
  {
    id: "projects", // all projects
    chip: "Projects", // chip label
    ask: "What projects has she built?", // chip question
    phrases: ["side projects", "personal projects", "what has she built", "github projects"], // project phrases
    words: ["project", "projects", "github", "built", "build", "portfolio", "repo", "repos", "code"], // project words
    text: ["Four projects, all with code on GitHub:"], // lead in
    bullets: [
      "CISO for a Day: a browser game about running security at a payments company, with 12 crises and real framework mappings. You can play it right now.", // project 1
      "Phishing Email Detector: group project web app that classifies suspicious emails and finds the most similar known scams, with 98.5% precision on held out test emails.", // project 2
      "Mini Threat Intelligence Harvester: Python tool that collects and correlates indicators from multiple OSINT feeds.", // project 3
      "Smart Contract for Ethereum Transactions: Solidity contract tested with Truffle and Ganache; fixed 3 critical vulnerabilities and improved reliability by 30%.", // project 4
    ],
    links: [L.gamePlay, L.projects, L.github], // useful links
    next: ["cisogame", "phishdetector", "threatintel"], // suggested next topics
  },
  {
    id: "cisogame", // security leadership game
    chip: "CISO for a Day", // chip label
    ask: "Tell me about the CISO for a Day game.", // chip question
    phrases: ["ciso for a day", "ciso game", "security game", "strategy game"], // game phrases
    words: ["game", "play", "playable", "simulation"], // game words
    text: [
      "CISO for a Day is a browser strategy game Sarmishta created with AI assisted development. You run security at a fictional payments company for eight quarters, choosing what to fund and how to answer a crisis each quarter.", // what
      "It has 12 crises. Its controls map to NIST CSF 2.0, and its scenarios draw on MITRE ATT&CK and New York's financial cybersecurity rule. Its balance was checked with 10,000 simulated games.", // detail
    ],
    links: [L.gamePlay], // play link
    next: ["phishdetector", "strengths", "projects"], // suggested next topics
  },
  {
    id: "phishdetector", // phishing email detector project
    chip: "Phishing detector", // chip label
    ask: "Tell me about the phishing email detector project.", // chip question
    phrases: ["phishing email detector", "phishing detector", "email detector", "phishing project", "detect phishing"], // detector phrases
    words: ["detector", "classifier", "fastapi", "embeddings", "scam", "scams"], // detector words
    text: [
      "Sarmishta worked on a group project that built a phishing email detector: paste in a suspicious email and it gives a verdict with a confidence score, plus the most similar known emails and their scam family.", // what
      "On 2,545 held out test emails it reached 98.5% precision and 94.6% recall. It still caught 93.2% of phishing emails after they were reworded.", // result
    ],
    links: [L.phishRepo], // repo link
    next: ["threatintel", "phishing", "projects"], // suggested next topics
  },
  {
    id: "smartcontract", // ethereum project
    chip: "Smart contract", // chip label
    ask: "Tell me about the Ethereum smart contract project.", // chip question
    phrases: ["smart contract", "defi risk", "digital assets"], // contract phrases
    words: ["ethereum", "solidity", "blockchain", "defi", "truffle", "ganache", "web3", "contract"], // contract words
    text: [
      "At Heriot Watt University (Sep 2024 to May 2025), Sarmishta developed decentralized smart contract logic in Solidity for secure on chain Ethereum transactions.", // what
      "She researched DeFi transaction security and smart contract risk, then tested the contract with Truffle Suite and Ganache, finding and fixing 3 critical vulnerabilities and improving contract reliability by 30%.", // result
    ],
    links: [L.ethRepo], // repo link
    next: ["fintech", "threatintel", "projects"], // suggested next topics
  },
  {
    id: "threatintel", // threat intel project
    chip: "Threat intel tool", // chip label
    ask: "Tell me about the threat intelligence harvester.", // chip question
    phrases: ["threat intelligence", "threat intel", "open source intelligence"], // CTI phrases
    words: ["harvester", "osint", "indicators", "ioc", "iocs", "cti", "feeds"], // CTI words
    text: [
      "The Mini Threat Intelligence Harvester is a Python tool Sarmishta built to collect, process, and analyze large data sets from multiple open source intelligence feeds.", // what
      "She designed data pipelines that structure raw indicators into actionable insights, then correlated indicators across sources to flag suspicious patterns and anomalous behavior for detection and investigation.", // how
    ],
    links: [L.ctiRepo], // repo link
    next: ["projects", "skills", "mashreq"], // suggested next topics
  },
  {
    id: "education", // degrees
    chip: "Education", // chip label
    ask: "What is Sarmishta studying?", // chip question
    phrases: ["masters degree", "bachelors degree", "where did she study", "what is she studying"], // education phrases
    words: ["education", "study", "studying", "degree", "masters", "master", "bachelor", "university", "school", "college", "gpa", "nyit", "heriot", "watt"], // education words
    text: ["Her education:"], // lead in
    bullets: [
      "MS Cybersecurity, New York Institute of Technology, Manhattan (Sep 2025 to Dec 2026), GPA 3.8", // degree 1
      "BSc Computer Science (Hons) Cybersecurity, Heriot Watt University, Dubai (Sep 2021 to Jul 2025), GPA 3.7", // degree 2
    ],
    links: [L.credentials], // useful links
    next: ["certifications", "leadership", "availability"], // suggested next topics
  },
  {
    id: "certifications", // certs
    chip: "Certifications", // chip label
    ask: "What certifications does she have?", // chip question
    phrases: ["job simulation", "linkedin learning"], // cert phrases
    words: ["certification", "certifications", "certificate", "certificates", "certified", "cert", "certs", "forage", "mastercard", "deloitte", "courses"], // cert words
    text: ["Certifications and simulations:"], // lead in
    bullets: [
      "Blockchain: Beyond the Basics (LinkedIn Learning, 2025)", // cert 1
      "IT Security Foundations: Network Security (LinkedIn Learning, 2025)", // cert 2
      "Mastercard Cybersecurity Job Simulation (Forage)", // cert 3
      "Deloitte Cybersecurity Job Simulation (Forage)", // cert 4
    ],
    links: [L.credentials], // useful links
    next: ["education", "skills"], // suggested next topics
  },
  {
    id: "leadership", // leadership
    chip: "Leadership", // chip label
    ask: "What leadership experience does she have?", // chip question
    phrases: ["cybersecurity club", "club president", "take initiative"], // leadership phrases
    words: ["leadership", "lead", "leader", "club", "president", "initiative", "ownership", "extracurricular"], // leadership words
    text: [
      "Sarmishta is the current President of the Cybersecurity Club at her school.", // club
      "At work she shows the same ownership: at Bloomberg she delivered recommendations directly to CISO leadership and proactively surfaced an untracked group of employees in the phishing data.", // work
    ],
    next: ["strengths", "bloomberg", "culture"], // suggested next topics
  },
  {
    id: "strengths", // why hire
    chip: "Why hire her", // chip label
    ask: "Why should we hire Sarmishta?", // chip question
    phrases: ["why hire", "why should we", "stand out", "best at", "what makes her", "unique"], // strengths phrases
    words: ["strength", "strengths", "hire", "value", "different", "standout", "qualities"], // strengths words
    text: ["Three things stand out:"], // lead in
    bullets: [
      "She speaks business risk. At Bloomberg she turned a Microsoft 365 migration into risk based recommendations for CISO leadership.", // strength 1
      "She is analytical and hands on: SIEM monitoring and alert tuning at Mashreq Bank, and a phishing analytics dashboard with a resilience ratio and composite human risk score.", // strength 2
      "She takes ownership, from leading her school's Cybersecurity Club to surfacing risks nobody was tracking.", // strength 3
    ],
    links: [L.resume, L.email], // useful links
    next: ["bloomberg", "roles", "contact"], // suggested next topics
  },
  {
    id: "interests", // motivation
    chip: "Motivation", // chip label
    ask: "Why is she into cybersecurity?", // chip question
    phrases: ["why cybersecurity", "why security", "what drives", "what motivates"], // motivation phrases
    words: ["motivation", "motivated", "passion", "passionate", "interest", "interests", "story", "curious", "excited"], // motivation words
    text: [
      "Sarmishta is motivated by understanding how systems break and how to protect them at scale. Her work in banking and at Bloomberg deepened her interest in risk, compliance, and fraud prevention: protecting people's data, money, and identity.", // why
      "She is especially curious about AI security, cloud security across AWS and Azure, threat intelligence, and building risk programs that anticipate problems instead of only reacting to them.", // interests
    ],
    next: ["roles", "fintech", "culture"], // suggested next topics
  },
  {
    id: "culture", // team fit
    chip: "Team fit", // chip label
    ask: "What kind of team is she looking for?", // chip question
    phrases: ["work environment", "team culture", "kind of team", "ideal team"], // culture phrases
    words: ["culture", "team", "environment", "workplace", "manager", "mentor", "mentorship"], // culture words
    text: ["She does her best work on collaborative, fast paced teams where she can combine technical analysis with business thinking, own work end to end, and learn from experienced mentors and real security decisions."], // reply
    next: ["roles", "strengths", "contact"], // suggested next topics
  },
  {
    id: "location", // where
    chip: "Location", // chip label
    ask: "Where is she based?", // chip question
    phrases: ["where is she", "based in", "new york", "willing to relocate", "work from"], // location phrases
    words: ["location", "where", "based", "nyc", "relocate", "relocation", "remote", "hybrid", "onsite", "dubai"], // location words
    text: [
      "Sarmishta is based in the New York City area and is focused on roles in New York.", // where
      "She previously studied and worked in Dubai, UAE. For questions about work arrangements, reach out to her directly.", // background
    ],
    links: [L.email], // contact link
    next: ["availability", "roles", "contact"], // suggested next topics
  },
  {
    id: "languages", // spoken languages
    chip: "Languages", // chip label
    ask: "What languages does she speak?", // chip question
    phrases: ["languages does she speak", "spoken languages"], // language phrases
    words: ["language", "languages", "english", "hindi", "telugu", "arabic", "speak", "speaks"], // language words
    text: ["She speaks English (fluent), Hindi (fluent), Telugu (native), and Arabic (intermediate)."], // reply
    next: ["location", "summary"], // suggested next topics
  },
  {
    id: "resume", // resume
    chip: "Resume", // chip label
    ask: "Can I see her resume?", // chip question
    phrases: ["see her resume", "download resume", "her cv"], // resume phrases
    words: ["resume", "cv", "pdf"], // resume words
    text: ["Here is Sarmishta's latest resume. It opens in this tab."], // reply
    links: [L.resume, L.linkedin], // useful links
    next: ["experience", "skills", "contact"], // suggested next topics
  },
  {
    id: "contact", // contact
    chip: "Contact", // chip label
    ask: "How can I contact her?", // chip question
    phrases: ["get in touch", "reach out", "reach her", "contact her", "phone number", "set up a call", "schedule a call"], // contact phrases
    words: ["contact", "email", "phone", "call", "linkedin", "reach", "connect", "interview", "chat"], // contact words
    text: [
      `You can email Sarmishta at ${EMAIL}, call +1 (917) 499 2185, or connect on LinkedIn. She is happy to set up a conversation with recruiters and hiring managers.`, // contact details
    ],
    links: [L.email, L.linkedin, L.resume], // contact links
    next: ["roles", "availability"], // suggested next topics
  },
  {
    id: "private", // salary and work authorization questions
    chip: "Logistics", // chip label
    ask: "What are her salary expectations?", // chip question
    phrases: ["salary expectations", "expected salary", "work authorization", "visa sponsorship", "need sponsorship"], // private phrases
    words: ["salary", "compensation", "pay", "visa", "sponsorship", "sponsor", "authorization", "opt", "stem", "h1b"], // private words
    text: ["That's best discussed with Sarmishta directly so you get an accurate, current answer. You can reach her by email or LinkedIn."], // reply
    links: [L.email, L.linkedin], // contact links
    next: ["roles", "availability"], // suggested next topics
  },
];

// Topics offered when the chat opens or after a miss
const startChips = ["bloomberg", "roles", "grc", "strengths", "contact"]; // default chips

// Words that carry no meaning for matching
const stopWords = new Set(["the", "a", "an", "is", "are", "was", "were", "does", "do", "did", "she", "her", "hers", "sarmishta", "sarmishtas", "can", "you", "me", "tell", "what", "about", "of", "to", "in", "on", "for", "and", "or", "it", "i", "my", "we", "us", "with", "at", "have", "has", "any", "some", "please"]); // ignored words

// Look up a topic by id
const topicById = (id) => topics.find((t) => t.id === id); // returns the topic object or undefined

// Lowercase the text, drop punctuation, and squash spaces
const normalize = (text) =>
  ` ${text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9&/+ ]/g, " ").replace(/\s+/g, " ").trim()} `; // padded with spaces so word matching is easy

// Very small stemmer so "migrating", "migrated" and "migration" meet in the middle
const stem = (word) => word.replace(/(ing|ed|es|s)$/, ""); // strips common endings

// Score how well a question matches one topic
const scoreTopic = (topic, norm, stems) => {
  let score = 0; // running total
  topic.phrases.forEach((p) => { if (norm.includes(` ${p} `) || norm.includes(p)) score += 3; }); // phrases are strong evidence
  topic.words.forEach((w) => {
    if (stopWords.has(w)) return; // skip filler words in the topic list
    if (norm.includes(` ${w} `)) score += 2; // exact word hit
    else if (stems.has(stem(w))) score += 1; // softer hit on the word's stem
  });
  if (topic.generic && score > 0) score -= 1.5; // broad topics step aside for specific ones
  return score; // final score for this topic
};

// Pick the best topic, or two when the question clearly covers both
const findAnswer = (question) => {
  const norm = normalize(question); // cleaned question text
  const stems = new Set(norm.trim().split(" ").filter((w) => !stopWords.has(w)).map(stem)); // stemmed meaningful words
  const ranked = topics
    .map((t) => ({ topic: t, score: scoreTopic(t, norm, stems) })) // score every topic
    .filter((r) => r.score > 0) // keep only matches
    .sort((a, b) => b.score - a.score); // best first
  const leftover = [...stems].filter((w) => !["who", "know", "tell", "more", "she", "anything"].includes(w)); // words that name a specific subject
  if (!ranked.length) return leftover.length === 0 ? [topicById("summary")] : []; // "tell me about Sarmishta" gets the summary, unknown subjects get the fallback
  const [best, second] = ranked; // the two strongest matches
  const small = ["greeting", "thanks"]; // light topics that should not crowd out a real answer
  if (small.includes(best.topic.id) && second && second.score >= 2) return [second.topic]; // "hi, what roles..." answers the roles part
  if (second && second.score >= 2 && second.score >= best.score * 0.8 && !small.includes(second.topic.id)) return [best.topic, second.topic]; // two real topics asked at once
  return [best.topic]; // a single clear answer
};

// Make a link element (internal anchors close the chat so the section is visible)
const makeLink = (link) => {
  const a = document.createElement("a"); // new link
  a.className = "ai-link"; // styled as a small button
  a.href = link.href; // destination
  a.textContent = link.text; // label
  if (link.href.startsWith("http")) { a.target = "_blank"; a.rel = "noreferrer"; } // external sites open separately
  if (link.href.startsWith("#")) a.addEventListener("click", closeAiPanel); // jump links close the chat
  return a; // ready to insert
};

// Add a message bubble; bot messages can carry bullets and links
const addMessage = (sender, parts = {}) => {
  const bubble = document.createElement("div"); // message container
  bubble.className = `ai-message ${sender}`; // bot or user styling
  (parts.text || []).forEach((t) => { const p = document.createElement("p"); p.textContent = t; bubble.appendChild(p); }); // paragraphs
  if (parts.bullets?.length) { // optional list
    const ul = document.createElement("ul"); // list element
    parts.bullets.forEach((b) => { const li = document.createElement("li"); li.textContent = b; ul.appendChild(li); }); // each bullet
    bubble.appendChild(ul); // attach list
  }
  if (parts.text2) { const p = document.createElement("p"); p.textContent = parts.text2; bubble.appendChild(p); } // closing line
  if (parts.links?.length) { // optional link row
    const row = document.createElement("div"); // container
    row.className = "ai-links"; // styled row
    parts.links.forEach((l) => row.appendChild(makeLink(l))); // each link button
    bubble.appendChild(row); // attach row
  }
  aiMessages.appendChild(bubble); // show the message
  aiMessages.scrollTop = aiMessages.scrollHeight; // keep the newest message in view
  return bubble; // returned so callers can remove it (typing indicator)
};

// Show the three dot typing indicator
const showTyping = () => {
  const bubble = document.createElement("div"); // indicator container
  bubble.className = "ai-message bot ai-typing"; // styled as a bot bubble
  bubble.setAttribute("aria-label", "Assistant is typing"); // screen reader label
  bubble.innerHTML = "<span></span><span></span><span></span>"; // three animated dots (static markup, no user data)
  aiMessages.appendChild(bubble); // show it
  aiMessages.scrollTop = aiMessages.scrollHeight; // scroll to it
  return bubble; // so it can be removed later
};

// Replace the chip row with follow up questions
const setChips = (ids) => {
  aiSuggestions.replaceChildren(); // clear old chips
  ids.map(topicById).filter(Boolean).slice(0, 4).forEach((t) => { // up to four valid topics
    const b = document.createElement("button"); // chip button
    b.type = "button"; // never submits the form
    b.textContent = t.chip; // short label
    b.addEventListener("click", () => ask(t.ask)); // asks that topic's question
    aiSuggestions.appendChild(b); // show the chip
  });
};

// Fallback when nothing matches
const fallback = {
  text: ["I don't have that detail in Sarmishta's profile, but she'd be glad to answer it directly. Here are some things I can help with, or try asking about her Bloomberg work, GRC skills, projects, or availability."], // reply
  links: [L.email, L.linkedin], // contact links
}; // shown with the start chips

// Track recent topics so follow ups don't repeat what was just covered
const covered = new Set(); // topic ids already answered

// Handle one question end to end
let busy = false; // prevents overlapping answers
const ask = (question) => {
  const q = question.trim(); // drop surrounding spaces
  if (!q || busy) return; // ignore empty input or double clicks
  openAiPanel(); // make sure the chat is visible
  busy = true; // lock until the answer is shown
  addMessage("user", { text: [q] }); // echo the question
  aiInput.value = ""; // clear the text box
  const typing = showTyping(); // typing indicator
  const matches = findAnswer(q); // decide what to answer
  const delay = 350 + Math.min(700, matches.length * 300); // short, natural pause
  window.setTimeout(() => {
    typing.remove(); // hide the indicator
    if (!matches.length) { addMessage("bot", fallback); setChips(startChips); busy = false; return; } // nothing matched
    matches.forEach((t) => { addMessage("bot", t); covered.add(t.id); }); // answer each matched topic
    const next = [...new Set(matches.flatMap((t) => t.next || []))].filter((id) => !covered.has(id)); // fresh follow ups
    setChips(next.length ? next : startChips.filter((id) => !covered.has(id)).concat(["contact"])); // fall back to defaults
    busy = false; // ready for the next question
  }, delay); // wait before answering
};

// Open the chat and focus the text box
function openAiPanel() {
  aiPanel.hidden = false; // show the panel
  window.setTimeout(() => aiInput.focus(), 50); // focus after it renders
}

// Close the chat
function closeAiPanel() {
  aiPanel.hidden = true; // hide the panel
}

// Start a fresh conversation
const resetChat = () => {
  aiMessages.replaceChildren(); // remove all messages
  covered.clear(); // forget covered topics
  addMessage("bot", { text: ["Hi! I'm Sarmishta's portfolio assistant. Ask me about her Bloomberg internship, GRC and FinTech security experience, projects, or how to reach her."] }); // welcome message
  setChips(startChips); // default chips
};

// Wire up the controls
closeAiPanel(); // start closed
resetChat(); // load the welcome message and chips
aiOpenButtons.forEach((b) => b.addEventListener("click", openAiPanel)); // open buttons
aiCloseButton.addEventListener("click", closeAiPanel); // close button
aiResetButton?.addEventListener("click", resetChat); // new chat button, if present
heroPromptButtons.forEach((b) => b.addEventListener("click", () => ask(b.dataset.aiPrompt))); // hero quick prompts
aiForm.addEventListener("submit", (e) => { e.preventDefault(); ask(aiInput.value); }); // typed questions
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !aiPanel.hidden) closeAiPanel(); }); // Escape closes the chat
