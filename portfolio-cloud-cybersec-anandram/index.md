# Anandram

Cybersecurity Student & Cloud Engineer. Chennai, India.

Cybersecurity student and cloud engineer specializing in secure-by-design cloud architecture, security guardrails, and automated incident response on AWS. Founder of Arifa Cyber Corps.

## Sections

- [About me](https://arenredd.github.io/#about): Cloud consultant at AWS, open-source contributor
- [Experience](https://arenredd.github.io/#experience): Where I've worked
- [Education](https://arenredd.github.io/#education): AIT (B.E. CSE Cybersecurity)
- [Skills & Technologies](https://arenredd.github.io/#skills): What I work with
- [Things I've built](https://arenredd.github.io/#projects): Projects and samples
- [Achievements](https://arenredd.github.io/#achievements): Certifications, contests, hackathons
- [Focus Areas](https://arenredd.github.io/#services): What I work on
- [Developer Activity](https://arenredd.github.io/#stats): GitHub contributions and activity
- [News](https://arenredd.github.io/#news): Hackathon victories, releases and leadership milestones, newest first
- [Let's talk](https://arenredd.github.io/#contact): Send a note or schedule a chat

## About

- Hi, my name is Anandram.
- Cybersecurity student and cloud builder with a secure-by-design approach. Developing automated AWS architectures, incident response workflows, and containerized deployments.
- Cloud & DevOps: AWS Organizations (OU hierarchy, SCPs, Control Tower landing zone governance), Amazon SageMaker and Bedrock security, EventBridge, Docker, Linux, least-privilege IAM guardrails, MLOps model drift, and aws-samples patterns.
- B.E. in Computer Science (Cybersecurity) at Arifa Institute of Technology (2025-2028). Diploma in Engineering (80%). AWS Certified Cloud Practitioner.
- 15+ hackathon winner, AWS Student Builder Lead - $80K grant before final year, Cyber Club President - 500+ students, 15+ sessions, built curriculum

## Impact

- Customer engagements: 3 (Financial services and enterprise customers)
- Years at AWS: 2+
- AWS Projects: 4 (Production-shaped architectures and labs)
- Students Mentored: 500+ (Sessions conducted via Arifa Cyber Corps)
- AWS Student Builder: 1st (1st Prize in cloud learning & community)
- Google Ambassador: Lead (Selected Google Student Ambassador)

## Experience

### Cloud Engineer Intern (Stipend), TSF Group

January 2024 - June 2024 | Chennai, Tamil Nadu | Internship

Designed serverless vehicle tracking on AWS, led on-premise SaaS migration, and built decoder microservices with IaC.

#### Serverless Vehicle Tracking & Cloud Migration (Jan 2024 - Jun 2024)

- Designed and implemented a serverless architecture on AWS for a real-time vehicle tracking system.
- Successfully led the migration of an on-premise microservice solution to a cloud-based SaaS platform.
- Developed a high-performance decoder microservice for Teltonika GPS tracking devices.
- Implemented Infrastructure as Code (IaC) using AWS CloudFormation, CDK, and Terraform.
- Skills: AWS, Serverless, Terraform, AWS CDK, CloudFormation, Microservices, Python, Docker, DynamoDB, CI/CD

### IT Support Engineer, FusionWorks Technologies

October 2023 - December 2023 | Thiruvarur, Tamil Nadu | Intern

Provided IT support, system administration, data validation, and process improvements across business systems.

#### IT Infrastructure & Data Operations (Oct 2023 - Dec 2023)

- Conducted data analysis and digital documentation reviews to proactively identify and respond to operations.
- Assisted in system upgrades, data validation, and process improvements to enhance tracking capabilities.
- Maintained network endpoint reliability and resolved technical support escalations.
- Skills: IT Support, Networking, System Upgrades, Data Validation, Documentation, Linux

### Founder, Arifa Cyber Corps (Cybersecurity & Cloud Club)

2025 - Present

- Founded and lead campus cybersecurity and cloud club, delivering hands-on sessions for 500+ students.
- Organize peer-led training on AWS cloud infrastructure, security baselines, and CTF challenges.

### Campus Ambassador, AWS Student Builder & Google Student Ambassador

2025 - Present

- Recognised as an AWS Student Builder for cloud learning and active community contributions.
- Selected as Google Student Ambassador for promoting Google developer initiatives and technology on campus.

## Projects

### Featured

- **AI Threat Detection Engine** (October 2026): AI-powered threat detection engine that analyzes nginx access logs using a 3-model ML ensemble (Autoencoder, Random Forest, Isolation Forest) exported to ONNX to classify HTTP traffic as benign or malicious in real-time with sub-millisecond inference.
  - Tech: Python, PyTorch, ONNX, Docker, React 19, FastAPI, scikit-learn, WebSockets, Nginx
  - Problem: Traditional web application firewalls rely solely on static regex signatures that struggle with zero-day evasion, while heavy ML pipelines introduce unacceptable request latency.
  - What I built: Architected an asynchronous 4-stage pipeline that pairs instant rule matching with a 3-model ML ensemble exported to ONNX for sub-millisecond CPU scoring.
  - Key decisions: Used ONNX runtime for CPU inference to avoid GPU dependency in container sidecars; Combined unsupervised anomaly detection (Autoencoder + Isolation Forest) with supervised classification (Random Forest); Streamed detection events over WebSockets to decouple inference from dashboard rendering; Packaged as a drop-in Docker sidecar that mounts nginx log volumes directly
  - Outcome: Achieved real-time classification of HTTP attacks (SQLi, XSS, SSRF) with sub-millisecond inference latency and zero downtime.
  - Links: [GitHub](https://github.com/ArenRedd/ai-threat-detection)
- **SOC Automation Lab (Wazuh, Shuffle, TheHive)** (November 2026): End-to-end Security Operations Center (SOC) automation lab integrating Wazuh SIEM for host and network detection, Shuffle SOAR for automated response workflows, and TheHive for centralized incident case management.
  - Tech: Wazuh, Shuffle SOAR, TheHive, Sysmon, Docker, Python, Elasticsearch, Cortex, Linux
  - Problem: Security analysts in enterprise SOCs face overwhelming alert fatigue and slow manual triage when correlating endpoint telemetry with threat intelligence.
  - What I built: Constructed an automated detection and response ecosystem connecting Wazuh SIEM, Shuffle SOAR webhooks, and TheHive case management.
  - Key decisions: Deployed Sysmon with customized configuration to catch credential theft techniques (LSASS access, Mimikatz); Automated tier-1 triage by orchestrating VirusTotal and AbuseIPDB API lookups inside Shuffle SOAR; Configured webhooks to automatically escalate High and Critical alerts directly to TheHive with actionable forensic tasks
  - Outcome: Reduced incident triage and enrichment time from 15+ minutes per alert down to under 5 seconds with full contextual observables.
  - Links: [GitHub](https://github.com/ArenRedd/soc-automation-lab)
- **Security Incident Response Automation on AWS** (July 2026): Production-ready incident response automation architecture that ingests security findings from AWS Security Hub and Amazon GuardDuty via EventBridge, triggering automated Lambda containment playbooks and SNS notifications.
  - Tech: AWS Security Hub, Amazon EventBridge, AWS Lambda, Amazon GuardDuty, Amazon SNS, IAM, CloudWatch, Python
  - Problem: Cloud environments experience credential exfiltration and unauthorized resource access that require immediate containment before human operators can respond.
  - What I built: Developed a serverless automated incident response framework deploying EventBridge-triggered Lambda containment playbooks across Security Hub findings.
  - Key decisions: Used EventBridge pattern filtering to trigger containment only on High and Critical findings; Created deterministic isolation actions (security group swapping, IAM session invalidation) that preserve forensic state; Employed SNS topics with dead-letter queues to guarantee alert delivery without dropping notifications
  - Outcome: Contained compromised cloud instances and invalidated leaked IAM credentials within 3 seconds of GuardDuty detection.
  - Links: [GitHub](https://github.com/ArenRedd/security-incident-response-automation)
- **Advanced Blue-Green Deployments with CodeDeploy** (June 2026): Sophisticated zero-downtime deployment pipeline for containerized microservices on Amazon ECS and serverless AWS Lambda, featuring traffic shifting via Application Load Balancer and automated CloudWatch alarm-driven rollbacks.
  - Tech: AWS CodeDeploy, Amazon ECS, AWS Lambda, Application Load Balancer, CloudWatch Alarms, Terraform, Docker
  - Problem: Traditional rolling deployments risk service interruption, expose all users to bugs simultaneously, and require slow manual rollback procedures.
  - What I built: Engineered an automated blue/green pipeline pairing ALB traffic shifting with CodeDeploy lifecycle hooks and CloudWatch alarm rollbacks.
  - Key decisions: Utilized dual ALB target groups so green environments can be fully validated before receiving production traffic; Configured automated rollback triggers on p99 latency spikes and HTTP 5xx error thresholds; Implemented pre-traffic Lambda hook to run database schema compatibility checks prior to switching listeners
  - Outcome: Achieved 100% zero-downtime deployments with automated rollback within 60 seconds if error thresholds are breached.
  - Links: [GitHub](https://github.com/ArenRedd/advanced-blue-green-deployments)
- **TOR-UNVEIL: Network Forensics & Deanonymization** (August 2026): Cybersecurity research and forensics platform developed to trace Tor network traffic by correlating statistical activity patterns, consensus relay descriptors, entry guard node timing, and PCAP packet captures with confidence scoring.
  - Tech: Python, Scapy, Wireshark / PCAP, Network Forensics, Tor Metrics API, Statistical Analysis, FastAPI
  - Problem: Anonymity networks like Tor conceal threat actor command-and-control infrastructure, creating significant challenges for digital forensics and incident investigations.
  - What I built: Created an analytical forensic framework that ingests network packet captures and correlates traffic bursts against Tor consensus relay telemetry.
  - Key decisions: Applied statistical timing-correlation algorithms based on RAPTOR research across packet arrival intervals; Queried real-time Tor metrics archive to cross-reference historical relay uptime and bandwidth capacities; Generated probabilistic confidence scores rather than deterministic claims to assist law enforcement forensic documentation
  - Outcome: Successfully demonstrated entry-guard correlation on forensic lab test captures with high confidence scoring.
  - Links: [GitHub](https://github.com/ArenRedd/TOR-UNVEIL)
- **Enterprise Secure Company Network Architecture** (December 2025): Master-level multi-tier enterprise network architecture designed in Cisco Packet Tracer, featuring Cisco ASA firewalls with three security zones (Inside, Outside, DMZ), dual-ISP BGP/failover, HSRP redundancy, OSPF routing, and VLAN segmentation.
  - Tech: Cisco ASA Firewalls, Cisco Packet Tracer, OSPF, HSRP, VLANs & 802.1Q, ACLs & NAT, VoIP (Cisco 2811), VPN
  - Problem: Growing mid-size enterprise networks suffer from flat unsegmented subnets, single points of failure at the WAN edge, and lack of firewall perimeter isolation.
  - What I built: Engineered a complete enterprise topology with dual-firewall perimeter, HSRP core switching, OSPF backbone, and multi-zone access control.
  - Key decisions: Segmented infrastructure into Inside, DMZ, and Outside security zones with stateful packet inspection on Cisco ASA; Configured HSRP on core switches to ensure sub-second failover for all department subnets; Isolated public-facing services into a dedicated DMZ to prevent lateral movement into corporate databases
  - Outcome: Simulated full campus failure scenarios with 0 packet loss during primary link drops and verified strict isolation against unauthorized lateral scans.
  - Links: [GitHub](https://github.com/ArenRedd/Secure-Company-Network-Architecture)

### Other

- **Serverless Data Lake Architecture on AWS** (July 2026): Scalable enterprise data lake architecture leveraging shared AWS Lambda layers, AWS Glue ETL jobs, Amazon EventBridge orchestration, Amazon S3 tiered storage, and automated data quality validation with quarantine handling.
  - Tech: AWS Lambda, AWS Glue, Amazon EventBridge, Amazon S3, AWS Athena, CloudWatch, Python
  - Links: [GitHub](https://github.com/ArenRedd/serverless-data-lake-architecture)
- **Oracle to PostgreSQL Heterogeneous Migration** (July 2026): Production-grade database migration blueprint moving enterprise workloads from on-premises Oracle databases to Amazon Aurora PostgreSQL using AWS Database Migration Service (DMS) and Schema Conversion Tool (SCT) with continuous replication (CDC).
  - Tech: AWS DMS, Amazon Aurora PostgreSQL, AWS SCT, Oracle DB, CloudWatch, IAM, SQL
  - Links: [GitHub](https://github.com/ArenRedd/oracle-to-postgresql-migration-dms)

### Community and tools

- **Hermes Agent Expert Knowledge Skill** (October 2026): Comprehensive reference knowledge skill and specialized subagent bundle for Hermes Agent (Nous Research), providing instant architecture blueprints, configuration mastery, CLI tools, messaging gateway integration, and VPS hardening playbooks.
  - Tech: Hermes Agent, AI Agents, Markdown, Python, YAML, Nous Research, MCP, Bash
  - Links: [GitHub](https://github.com/ArenRedd/hermes-knowledge-skill)
- **Hermes Agent Skill Forge & Playbooks** (October 2026): Toolkit and playbook repository designed to build, test, and deploy production-grade agent skills, custom MCP server plugins, and autonomous workflows on the Hermes Agent platform.
  - Tech: Hermes Agent, Python, MCP (Model Context Protocol), TypeScript, Bash, Agentic Workflows
  - Links: [GitHub](https://github.com/ArenRedd/hermes-forge-repo)
- **Cybersecurity Research Blog & Digital Garden** (October 2026): Personal cybersecurity blog and technical portfolio built with modern static architecture, featuring deep-dive articles on ethical hacking, packet tracer architectures, AI agents, SOC automation, and real-world security experiments.
  - Tech: Hexo, HTML5, CSS3 / Stylus, JavaScript, GitHub Pages, Markdown, SEO
  - Links: [GitHub](https://github.com/ArenRedd/arenredd.github.io) | [Live](https://arenredd.github.io/)

## Open source contributions

- usestrix/strix: [Open-source AI penetration testing tool to find and fix your app’s vulnerabilities.](https://github.com/usestrix/strix) (open)
- elder-plinius/G0DM0D3: [LIBERATED AI CHAT](https://github.com/elder-plinius/G0DM0D3) (open)
- z00z/G0DM0D3: [LIBERATED AI CHAT](https://github.com/z00z/G0DM0D3) (open)
- morluto/rea: [Reverse engineer anything with agents, from app behavior down to native binaries.](https://github.com/morluto/rea) (open)
- jaredrhod/barehands: [Move things on your screen with your bare hands. A webcam-powered, hand-tracked interface for your AI. No headset. No controllers.](https://github.com/jaredrhod/barehands) (open)
- emmabostian/developer-portfolios: [A list of developer portfolios for your inspiration](https://github.com/emmabostian/developer-portfolios) (open)
- gireeshkumarreddy/cinematic-portofilo: [cinematic-portofilo](https://github.com/gireeshkumarreddy/cinematic-portofilo) (open)
- divyashrma18/GOT: [GOT](https://github.com/divyashrma18/GOT) (open)
- mohitvirli/mohitvirli.github.io: [Portfolio website in React-three-fiber, Drei & GSAP](https://github.com/mohitvirli/mohitvirli.github.io) (open)
- ashishps1/awesome-system-design-resources: [Learn System Design concepts and prepare for interviews using free resources.](https://github.com/ashishps1/awesome-system-design-resources) (open)
- BigBodyCobain/Shadowbroker: [Open-source intelligence for the global theater. Track everything from the corporate/private jets of the wealthy, and spy satellites, to seismic events in one unified interface. Hook an AI agent up…](https://github.com/BigBodyCobain/Shadowbroker) (open)
- MengTo/kage: [An interactive five-chapter night walk through a Kyoto mountain temple, rendered live in Three.js.](https://github.com/MengTo/kage) (open)
- juspay/hyperswitch: [Open source, composable payments platform | PCI compliant | SaaS and Self-host options | Enables connectivity to multiple payment, payout, fraud, vault and tokenization providers | Uplifts authoriz…](https://github.com/juspay/hyperswitch) (open)
- vectorize-io/hindsight: [Hindsight: Agent Memory That Learns](https://github.com/vectorize-io/hindsight) (open)
- daytonaio/daytona: [Daytona is a Secure and Elastic Infrastructure for Running AI-Generated Code](https://github.com/daytonaio/daytona) (open)
- mukul975/Anthropic-Cybersecurity-Skills: [817 structured cybersecurity skills for AI agents · Mapped to 6 frameworks: MITRE ATT&CK, NIST CSF 2.0, MITRE ATLAS, D3FEND, NIST AI RMF & MITRE F3 (Fight Fraud) · agentskills.io standard · Works w…](https://github.com/mukul975/Anthropic-Cybersecurity-Skills) (open)
- zarazhangrui/frontend-slides: [Create beautiful slides on the web using a coding agent's frontend skills](https://github.com/zarazhangrui/frontend-slides) (open)
- zarazhangrui/beautiful-html-templates: [A library of HTML slide templates designed so any coding agent can pick the right one and produce a beautiful deck on the user's behalf, automatically.](https://github.com/zarazhangrui/beautiful-html-templates) (open)
- emotixco/claude-skills-founder: [Claude Code skills for startup founders - product briefs, competitor analysis, pricing strategy, pitch decks, and GTM plans from your terminal](https://github.com/emotixco/claude-skills-founder) (open)
- ComposioHQ/awesome-claude-skills: [A curated list of awesome Claude Skills, resources, and tools for customizing Claude AI workflows](https://github.com/ComposioHQ/awesome-claude-skills) (open)
- proficientlyjobs/proficiently-claude-skills: [Claude Code skills for AI-powered job search, resume tailoring, and cover letter writing](https://github.com/proficientlyjobs/proficiently-claude-skills) (open)
- Imbad0202/academic-research-skills: [Academic Research Skills for Claude Code: research → write → review → revise → finalize](https://github.com/Imbad0202/academic-research-skills) (open)
- Ishan7390/10skills-video: [10skills-video](https://github.com/Ishan7390/10skills-video) (open)
- ArenRedd/AI-Chatbot-using-LLaMA2: [Uncensored AI: An open-source, unrestricted LLaMA 2 model for free and raw AI interactions.](https://github.com/ArenRedd/AI-Chatbot-using-LLaMA2) (open)
- dailymycode/handscanner: [handscanner](https://github.com/dailymycode/handscanner) (open)
- Deepsicaa/HandConnect: [HandConnect](https://github.com/Deepsicaa/HandConnect) (open)
- sickn33/agentic-awesome-skills: [2,884+ reusable AI agent skills for Claude Code, Codex, Cursor and Gemini CLI. AAS Core adds local catalog discovery, agent-owned selection and plan preview. CLI, MCP and plugins.](https://github.com/sickn33/agentic-awesome-skills) (open)
- Mubeen-jawed/TechFolio: [Open Source Project | Portfolio Website For Tech Professionals. Template to create your online presence without hassle.](https://github.com/Mubeen-jawed/TechFolio) (open)
- kaifcodec/user-scanner: [(2-in-1) Email & Username OSINT suite featuring native MCP support for deep data extraction just from a single Email/Username. Analyzes 2720+ actively maintained scan vectors (210+ email / 25…](https://github.com/kaifcodec/user-scanner) (open)
- farhanashrafdev/90DaysOfCyberSecurity: [This repository contains a 90-day cybersecurity study plan, along with resources and materials for learning various cybersecurity concepts and technologies. The plan is organized into daily tasks, …](https://github.com/farhanashrafdev/90DaysOfCyberSecurity) (open)
- Hamed233/Cybersecurity-Mastery-Roadmap: [A comprehensive, step-by-step guide to mastering cybersecurity from beginner to expert level with curated resources, tools, and career guidance](https://github.com/Hamed233/Cybersecurity-Mastery-Roadmap) (open)
- uttambodara/TryHackMeRoadmap: [A list of 350+ free TryHackMe rooms to kick off your cybersecurity learning, organized by topics for easy exploration and practical skill-building !](https://github.com/uttambodara/TryHackMeRoadmap) (open)
- BehiSecc/First-Bounty: [A complete, beginner-friendly bug bounty roadmap that takes you from zero experience to earning your first bounty.](https://github.com/BehiSecc/First-Bounty) (open)
- Jacksaur/Gorgeous-GRUB: [Collection of decent Community-made GRUB themes. Contributions welcome!](https://github.com/Jacksaur/Gorgeous-GRUB) (open)
- v1ewp0rt/evilware-theme: [SCI-FI SCIENTIST LINUX THEME](https://github.com/v1ewp0rt/evilware-theme) (open)
- malwarekid/SOAR-Flow: [SOAR Automation with Shuffle, Wazuh & TheHive | This project integrates Shuffle SOAR, Wazuh SIEM, and TheHive to automate security incident response. It enriches alerts using VirusTotal & AbuseIPDB…](https://github.com/malwarekid/SOAR-Flow) (open)
- jyotirawat224/Fraud-App-Detection-of-Google-play-store-apps-using-Decision-Tree: [This model has been tested on 3 different algorithms: Decision tree, Naïve Bayes, and Logistic regression. Then selected Decision Tree, giving the highest accuracy of 85%. Further Deployed the mode…](https://github.com/jyotirawat224/Fraud-App-Detection-of-Google-play-store-apps-using-Decision-Tree) (open)
- saturn-16/AI-Phishing-Detection-Web-App: [Phishing scams are more rampant than ever - and I wanted to do something about it. Over the last few weeks, I’ve been working on a project that combines AI, cybersecurity, and web development: A …](https://github.com/saturn-16/AI-Phishing-Detection-Web-App) (open)
- howardliu-cn/hexo-theme-clean-dark: [A Simple Clean Dark Theme for Hexo](https://github.com/howardliu-cn/hexo-theme-clean-dark) (open)
- B143KC47/VSC4T: [A dark and elegant Hexo theme inspired by the Visual Studio Code dark theme. Clean, responsive, and highly customizable for your blog.](https://github.com/B143KC47/VSC4T) (open)
- D-Sketon/hexo-theme-reimu: [一款博丽灵梦风格的Hexo主题 | A Hakurei Reimu style Hexo theme. Touhou](https://github.com/D-Sketon/hexo-theme-reimu) (open)
- codecrafters-io/build-your-own-x: [Master programming by recreating your favorite technologies from scratch.](https://github.com/codecrafters-io/build-your-own-x) (open)
- H1R0GH057/Anonymous: [Anonymous](https://github.com/H1R0GH057/Anonymous) (open)

## Skills

- AWS: Organizations, SCPs, RCPs, Tag Policies, Control Tower, IAM Identity Center, IAM, Security Hub, GuardDuty, Detective, Config, KMS, AWS Backup, Systems Manager Patch Manager, VPC, Transit Gateway, VPC IPAM, Direct Connect, Site-to-Site VPN, Network Firewall, Route 53, ALB, CloudFront, API Gateway, EC2, EBS, ECS, ECR, Lambda, S3, RDS, DynamoDB, SNS, EventBridge, Step Functions, CloudWatch, X-Ray, CloudFormation, CDK, CodePipeline, CodeBuild, CodeDeploy, SageMaker, Bedrock, Amazon Bedrock AgentCore, Amazon Q
- DevOps & IaC: Terraform, HCP Terraform, Atlantis, Infrastructure as Code, tftest, PyTest, Packer, Policy-as-Code, Checkov, DevSecOps, Docker, GitHub Actions, CI/CD Pipelines, GitOps, Blue-Green Deployment, Canary Deployments, Cloud Migration, Ansible, Jenkins, Linux
- AI / Machine Learning: MLOps, LLMOps, RAG Pipelines, LLM APIs, Prompt Engineering, Apache Airflow, Prefect, Feast (Feature Store), TensorFlow, Keras, PyTorch, Scikit-learn, Pandas / NumPy, Matplotlib, SHAP / Fairlearn, Ollama, Deep Learning, LSTM / Neural Networks, OpenCV / Image Processing
- AI Developer Tools: Claude Code, Kiro, MCP Protocol, AI Agent Frameworks, Anthropic SDK, OpenAI API, Cursor AI, GitHub Copilot
- Languages: Python, JavaScript, TypeScript, C++, Java, SQL, HCL, Bash, Go, C#, R, HTML/CSS
- Backend & Databases: Node.js, Express.js, FastAPI, REST API, GraphQL, WebSockets, JWT, OAuth, Multer, SQLAlchemy, Drizzle ORM, Mongoose, PostgreSQL, Neon, MongoDB, MySQL, Redis, SQLite
- Frontend: React, Next.js, Astro, Vite, Tailwind CSS, shadcn/ui, Motion, Three.js, Redux, React Router, Preact, Vue, MUI, Chart.js, Axios, Lucide
- Tools & Platforms: Git, VS Code, Jupyter Notebook, Postman, Figma, SonarQube, Vercel, Cloudflare Workers, Cloudflare R2, Render, GitHub Pages, pnpm, esbuild, Chrome Extensions, Unity
- CS Fundamentals: Data Structures & Algorithms, System Design, Object-Oriented Programming, Computer Networks, Operating Systems, Software Engineering, Database Management Systems
- Soft Skills: Leadership, Problem Solving, Communication, Teamwork, Critical Thinking, Adaptability
- Areas of Interest: Forward Deployed Engineering, DevOps & Cloud, AI/ML Engineering, AI Agents & MCP, Full-Stack Development, Open Source, Game Development

## Certifications

- [Fortinet Certified Associate in Cybersecurity](https://training.fortinet.com/admin/tool/certificate/index.php), Fortinet Training Institute. Issued 2025-06-20, expires 2027-06-20
- [Certified Red Team Operations Management (CRTOM)](https://courses.redteamleaders.com/exam-completion/4b23ffb3165481f6), Red Team Leaders. Issued 2025-12-28
- [Certified Cybersecurity Educator Professional (CCEP)](https://courses.redteamleaders.com/exam-completion/06fc9598650435b7), Red Team Leaders. Issued 2025-12-27
- [SC-200: Mitigate Threats using Microsoft Defender XDR](https://learn.microsoft.com/en-gb/users/anandrammohan-1678/achievements), Microsoft. Issued 2025-04-21
- [AZ-700: Designing Microsoft Azure Networking Solutions](https://learn.microsoft.com/en-gb/users/anandrammohan-1678/achievements), Microsoft. Issued 2025-05-22
- [Palo Alto Networks: Cloud Security Fundamentals](https://www.paloaltonetworks.com), Palo Alto Networks. Issued 2026-04-30
- [AWS Certified Cloud Practitioner](https://aws.amazon.com/certification/), Amazon Web Services Training and Certification. Issued 2026-05-11
- [Engineer AI Agents with Agent Development Kit (ADK)](https://www.cloudskillsboost.google), Google Cloud. Issued 2025-12-18
- [API Security Fundamentals '25](https://www.credly.com/badges/f57d93c2-7be5-4f21-a761-f7857dfa9505), APIsec University. Issued 2025-12-21
- [IBM: Cybersecurity Fundamentals](https://www.credly.com/badges/ddc4438a-cb59-461a-8bd1-9fe11818f520), IBM SkillsBuild. Issued 2025-06-01
- [IBM: Security Operations Center in Practice](https://www.credly.com/badges/79bd59ff-4357-4815-9cb3-762f3780d5ca), IBM SkillsBuild. Issued 2025-05-29
- [Cisco: Introduction to Cybersecurity](https://www.netacad.com), Cisco Networking Academy. Issued 2025-04-21
- [Fortinet: FortiGate 7.4 Operator](https://training.fortinet.com), Fortinet Training Institute. Issued 2025-06-20
- [Fortinet: Introduction to the Threat Landscape 3.0](https://training.fortinet.com), Fortinet Training Institute. Issued 2025-06-20
- [Reliance Foundation: Security Analyst Certificate Programme](https://www.skillindiadigital.gov.in), Reliance Foundation Skilling Academy. Issued 2026-08-16
- [Reliance Foundation: Foundation Course in Application Security](https://www.skillindiadigital.gov.in), Reliance Foundation Skilling Academy. Issued 2026-08-16
- [EC-Council: SQL Injection Attacks](https://codered.eccouncil.org), EC-Council. Issued 2025-10-21
- [Red Team Leaders: Cyber Security Architecture v1](https://courses.redteamleaders.com/completion/9bd36f7694d6a3b4), Red Team Leaders. Issued 2025-12-24
- [NPTEL: Cloud Computing (Elite)](https://nptel.ac.in), NPTEL. Issued 2026-04-01
- [LinkedIn Learning: Vulnerability Management in Cybersecurity](https://www.linkedin.com/learning/certificates/a5096b89d23ba050cd9066bb864d0667509793b9655f3eaee1bbdca3c27204c7), LinkedIn Learning. Issued 2026-03-19
- [Cybercrime Investigation: Hands-on Approach](https://www.tcpdf.org), Cybercrime Investigation Academy. Issued 2025-12-27
- [OpenLearn: Gamified Intelligent Cyber Aptitude & Skills Training](https://www.open.edu/openlearn), The Open University. Issued 2025-05-29

## Achievements

- 1st Place - Ideathon, XENO 2K26, Sir Isaac Newton College of Engineering & Technology (March 2026)
- 1st Place - PSG-STEP Dream2Reality Programme Hackathon, PSG-STEP & Defence Ecosystem (February 2026)
- 1st Place - Ideathon, FESTRONIX 2025, K. Ramakrishnan College of Technology (KRCT) (October 2025)
- 1st Prize - Academic Student Summit, E.G.S. Pillay Group of Institutions (September 2025)
- 2nd Prize - National Project Expo, Indra Ganesan Institute of Technology (2025)
- 3rd Prize - Kadarkalam Hackathon (StartupTN Smart Card), StartupTN & Arifa Innovation Council (July 2025)
- 4th Prize - CHAKRAVYUHA 2K26 24-Hour Hackathon, J.J. College of Engineering and Technology (April 2026)
- Individual Prize - Naan Mudhalvan x SFJ Hackathon, St. Joseph's College of Engineering (2025)
- Selected for Round 2 - MSME Hackathon, Ministry of MSME (2025)
- Participant & ML Lead - ISRO Hackathon (NetOracle), ISRO (2025)
- Startup Singam | Student Edition, Loyola College, Chennai (July 2026)
- Recursion Edition 2 - Shortlisted, VIT Chennai (September 2026)
- Top 10 Finalist - AICCI National Startup Summit, AICCI (August 2026)
- 4th Prize - Nimirndhu Nil Hackathon (State Level), State Level Hackathon (August 2026)
- AWS Student Builder - 1st Prize, Amazon Web Services (May 2026)
- AWS Solutions Architecture Job Simulation, AWS & Forage (January 2026)
- [GitHub](https://github.com/ArenRedd): contributions 482, pull requests 64, longest streak 28, languages Python 45%, Shell 25%, TypeScript 15%, JavaScript 10%, CSS 5%, fetched 2026-10-31

## Education

### Bachelor of Engineering in Computer Science (Cybersecurity)

Arifa Institute of Technology | Nagapattinam, Tamil Nadu, India | June 2025 - July 2028

- 1st Place - Ideathon at XENO 2K26 (Sir Isaac Newton College of Engg)
- 1st Place - PSG-STEP Dream2Reality Programme Hackathon (Defence Ecosystem)
- 1st Place - Ideathon at FESTRONIX 2025 (K. Ramakrishnan College of Technology)
- 1st Prize - Academic Student Summit (EGS Pillay Group of Institutions)
- 2nd Prize - National Project Expo (Indra Ganesan Institute of Technology)
- 3rd Prize - Kadarkalam Hackathon (StartupTN & AIIC, StartupTN Smart Card Awardee)
- 4th Prize - CHAKRAVYUHA 2K26 24-Hour Hackathon (J.J. College of Engineering)
- Individual Prize - Naan Mudhalvan x SFJ Hackathon (St. Joseph's College of Engg)
- Selected for Round 2 - MSME Hackathon
- ISRO Hackathon Participant - NetOracle AI-Powered Air-Gapped Network Security
- Founder & President - Arifa Cyber Corps (Cybersecurity & Cloud Club)
- AWS Student Builder Group Leader & Google Student Ambassador

### Diploma in Engineering

Government Polytechnic College | Tamil Nadu, India | June 2020 - July 2023

- CGPA: 80%
- Graduated with Distinction (Grade: 80%)

## Focus areas

- Forward Deployed Engineering: Embedded with customer teams as the DevOps lead, End-to-end delivery, from design to deployment, Customer requirements to tested Terraform modules, Enterprise and financial services engagements, Three solutions published under aws-samples, Internal tech talks on Terraform testing and GitOps
- Landing Zones & Cloud Governance: Organizations, Control Tower, Identity Center, SCP, RCP and tag policy guardrails as code, Security Hub, GuardDuty and Inspector baselines, Account baselines with least-privilege deploy roles, Delegated admin for organization-wide security
- Infrastructure as Code & CI/CD: Terraform modules tested with tftest, PyTest, Versioned Terraform module libraries, GitHub Actions, CodePipeline, OIDC roles, Blue-green and canary with auto rollback, Plan and test before every apply
- Cloud Networking: Transit Gateway hub-and-spoke with inspection, Self-service VPC onboarding automation, Multi-account VPC and IP address design, Route 53 DNS across accounts, Hybrid connectivity for on-premises networks
- MLOps & GenAI on AWS: SageMaker pipelines behind hard quality gates, Drift and fairness alarms trigger retraining, Blue-green endpoints with automatic rollback, Bedrock Guardrails and optional A2I review, Pipeline published as a solution on aws-samples
- AI Agents & Developer Tooling: MCP servers for Bedrock, tax filing, memory, A 16-plugin Claude Code marketplace, AI-DLC: CLAUDE.md, skills, hooks, subagents, Spec-driven design with Kiro, Claude Code, skillcheck: Agent Skills conformance on npm
- Full-Stack Projects: React 19 and Next.js 16 frontends, FastAPI and Node.js APIs with WebSockets, Postgres on Neon with Drizzle or SQLAlchemy, In-app AI assistants on read-only tools, Live on Vercel, Render and GitHub Pages

## Recent news

- 2026-09: Shortlisted for Recursion Edition 2 at VIT Chennai
- 2026-09: Secured 1st Prize at Academic Student Summit, E.G.S. Pillay Group of Institutions
- 2026-08: Ranked Top 10 Finalist at the AICCI National Startup Summit
- 2026-08: Secured 4th Prize at Nimirndhu Nil State-Level Hackathon
- 2026-07: Selected for Startup Singam Student Edition at Loyola College, Chennai
- 2026-05: Recognized as AWS Student Builder - 1st Prize for cloud contributions
- 2026-04: Won 4th Prize at CHAKRAVYUHA 2K26 24-Hour Hackathon at J.J. College of Engineering
- 2026-03: Won 1st Place in the Ideathon at XENO 2K26, Sir Isaac Newton College of Engineering
- 2026-02: Won 1st Place at the PSG-STEP Dream2Reality Programme Hackathon with Team R
- 2026-01: Completed AWS Solutions Architecture Job Simulation on Forage

## Contact

- Email: hello@anandram.me
- LinkedIn: https://www.linkedin.com/in/anandram-mohan/
- GitHub: https://github.com/ArenRedd
- Schedule a chat: https://cal.com/anand-ram-yxexfl

Personal projects and opinions are my own and do not represent Amazon or AWS.
