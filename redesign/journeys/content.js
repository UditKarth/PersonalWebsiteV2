// The words. Shorten freely, but add no
// claims, skills or numbers that are not in it, and keep simulation results labelled as such.
// AWS figures: only the ones printed in resume.pdf.
const gh = 'https://github.com/UditKarth/', garden = 'https://uditkarthik.vercel.app/';

export const person = {
  name: 'Udit Karthik',
  headline: 'I build backend systems and AI tools that other engineers rely on.',
  about: 'Software Engineer on Amazon Data Firehose at AWS. I like problems where cost, scale and safety all matter at once, and I like owning the result after launch. Lately that has meant AI agents for on-call engineers. On my own time I build robot-learning systems, from reinforcement learning in JAX to policies on a real robot arm.',
  place: 'San Francisco, CA',
  resume: '../resume.pdf',
  github: 'https://github.com/UditKarth',
  linkedin: 'https://www.linkedin.com/in/udit-karthikeyan-8a454b236/',
  writing: garden,
};

export const stats = [
  ['~27 PB/day', 'through the Kinesis ingestion system I work on'],
  ['360,000+', 'events per region per day in my cleanup workflow, across 40+ regions'],
  ['~95%', 'root-cause accuracy from my on-call agents, up from about 65 to 70%'],
  ['$100K+/month', 'saved by moving request throttling off a deprecated service'],
];

const aws = { title: 'Amazon Web Services', role: 'Software Engineer, Amazon Data Firehose', when: 'Feb 2025 to present' };
const coyoteland = {
  title: 'Coyoteland', role: 'Full Stack Developer', when: 'May 2023 to Jan 2024',
  slug: 'coyoteland', stack: 'JavaScript, Puppeteer, Node.js, Express, React, Python, Zapier',
  short: 'Built the land parcel scraper, covering more than 1 million parcels, and the backend behind its analytics.',
  points: [
    'Built a Puppeteer scraper that found land insights on more than 1 million parcels of land across the world.',
    'Scaled it across many county and parcel sources, running headless browser pages in parallel with retries for rate limits and bot blocks.',
    'Built the Node.js and Express backend and React visualizations that turned parcel data into insights for land buyers and sellers.',
    'Led a peer-to-peer marketing campaign that contributed to about 200% sales growth.',
  ],
};
const freelance = {
  title: 'Freelance', role: 'Frontend Engineer', when: 'May 2022 to Jan 2025',
  slug: 'freelance', stack: 'React, Next.js, Astro, Three.js, Tailwind, JavaScript',
  short: 'Delivered about 23 responsive websites for 10+ independent clients, from requirements to hosting.',
  points: [
    'Delivered about 23 responsive websites for 10+ independent clients, owning everything from requirements to hosting.',
    'Built the React frontend and the LLM integration for a client\'s AI travel agent web app.',
    'Built a phonetic learning web app with a custom content manager, used by about 10 to 15 teachers at one school.',
  ],
};
export const earlier = [coyoteland, freelance];

// the AWS work, as two stops on the scroll
export const work = [
  { ...aws, points: [
    'Cut worst-case JVM heap per channel 25x in a Kinesis ingestion system handling about 27 PB/day.',
    'Built a daily workflow that deletes terminated accounts\' Firehose streams across 40+ regions.',
    'Saved over $100K per month by moving request throttling off a deprecated service.',
  ] },
  { title: 'AI agents for on-call', role: 'Amazon Web Services', when: 'Bedrock AgentCore, LangGraph, MCP', points: [
    'Raised root-cause accuracy on paged tickets from about 65 to 70% to about 95%.',
    'Built the MCP server on-call engineers use every day.',
    'Graded the agent against past human analyses before launch.',
  ] },
];

// and in full, as case studies on the quick read
export const awsJob = {
  ...aws,
  summary: 'I design and own multi-region workflows, optimize streaming ingestion, launch new regions and build AI tools for on-call.',
  also: [
    'Launched Firehose in new regions, with the region build infrastructure written as AWS CDK in TypeScript.',
    'Saved over $100K per month across 48+ regions by moving request-load throttling for 11 control-plane APIs off a deprecated service.',
    'Built a frontend load balancer that improved resilience under high load and failure.',
  ],
};
export const awsStudies = [
  {
    slug: 'cleanup', title: 'Terminated-account cleanup',
    text: 'Designed and owned a daily workflow that deletes terminated accounts\' Firehose streams, processing more than 360,000 events per region per day across 40+ regions.',
    problem: 'Firehose had to delete the streams of terminated AWS accounts within a fixed deadline. The recommended queue-based design was safe and easy to build, but costly in repeated invocations.',
    built: ['A daily run that replays the day\'s account events, instead of a function call for each one.', 'Three checks before every delete, treating any ambiguous answer as an active account.', 'A rate limiter operators can use to pause it.'],
    result: 'I still own it after launch, including its on-call, alarms and fixes.',
    stack: 'Step Functions, Lambda, CDK, TypeScript, S3, STS',
  },
  {
    slug: 'oncall-agent', title: 'On-call root-cause agent',
    text: 'Built AI agents that raised root-cause accuracy on paged tickets from about 65 to 70% to about 95%, plus the MCP server on-call engineers use every day.',
    problem: 'On-call engineers were digging through alarms and logs by hand to reach a first root cause.',
    built: ['An agent that posts its analysis directly on the ticket, in two versions: Bedrock AgentCore and LangGraph.', 'The MCP server\'s remote architecture on Lambda and API Gateway, replacing a Docker image each engineer ran locally.'],
    result: 'Graded against past human analyses on replayed tickets before launch, which caught overconfident answers.',
    stack: 'Python, Bedrock AgentCore, LangGraph, MCP, Lambda, API Gateway, Docker',
    shows: ['LLM evals'],
  },
  {
    slug: 'ingestion', title: 'Kinesis ingestion performance',
    text: 'Cut worst-case JVM heap per channel 25x in a distributed system handling about 27 PB/day.',
    problem: 'The service was running out of heap, and a post-incident review had blamed retry buffers. I measured them first, which ruled them out.',
    built: ['Traced the real retention with a garbage-collection log baseline.', 'Bounded each delivery group, so one noisy channel can no longer exhaust a shared host\'s heap.'],
    result: 'The service needs fewer instances for the same customers.',
    stack: 'Java, JVM garbage collection, Kinesis, S3, DynamoDB',
  },
];

export const school = {
  title: 'University of Illinois Urbana-Champaign', role: 'B.S. in Computer Science', when: 'Aug 2022 to Dec 2024 / GPA 3.93',
  points: [
    'Coursework: Artificial Intelligence, Deep Learning, Real-Time Systems, Communication Networking.',
    'POINT VR: VR simulations in Unity of Einstein\'s spacetime and gravitational waves, built to get middle and high school students excited about physics.',
  ],
};

// Order here is the order on the page. `lead`: also on the scroll, using `points`.
// Work with no links is in private repos. Each has its own drawing in diagrams.js, by slug.
export const featured = [
  {
    slug: 'vla', lead: true, title: 'VLA Collapse Probe', badge: 'Simulation', when: 'Nov 2026',
    text: 'Does narrow fine-tuning quietly break a robot policy\'s ability to generalize?',
    points: ['Narrow fine-tuning cut unseen-task success from 86% to 8.7% in LIBERO simulation.', 'Offline metrics hid the damage.'],
    built: ['Ran the paired study, where narrow fine-tuning cut unseen-task success from 86% to 8.7% in simulation.', 'Built a batched rollout runner 2.35x faster in LIBERO simulation.', 'Found a robosuite rendering bug that silently corrupted multi-environment evaluations.'],
    result: 'Offline metrics hid the damage: held-out action MSE rose only 0.43 to 0.54 while unseen-task success fell from 43/50 to 4.3/50 in simulation.',
    stack: 'Python, PyTorch, LeRobot, SmolVLA, LIBERO, MuJoCo, robosuite', links: [],
  },
  {
    slug: 'ppo', lead: true, title: 'PPO from scratch in JAX', badge: 'Simulation', when: 'Dec 2026',
    text: 'Wrote PPO from scratch in JAX and matched the Brax reference on a GPU physics task.',
    points: ['99.3% mean success against Brax\'s 93.5%, over 3 seeds in MJX simulation.', 'Trained in 215 to 226 s on one RTX 4090 in simulation.'],
    built: ['PPO in JAX, trained in 215 to 226 s at up to 144.1k env-steps/s in simulation.', 'Diagnosed why domain-randomized training collapsed: simulator divergence at low friction blew up the observation normaliser.'],
    result: '99.3% mean success against Brax\'s 93.5% over 3 seeds on MJX PandaPickCube in simulation.',
    stack: 'JAX, MuJoCo MJX, MuJoCo Playground, Brax, Optax', links: [['Source', gh + 'JAX-PPO-Panda-Pick']],
  },
  {
    slug: 'pouring', lead: true, title: 'Solo Bottle Pouring', badge: 'Real robot', when: 'Jan 2026',
    text: 'An imitation-learning policy that finds, grasps and pours a bottle on a physical SO-101 arm.',
    points: ['Placed 4th at a robotics hackathon, built solo in about 18 hours.', 'Combined 3 demonstration datasets to train one ACT policy.'],
    built: ['Combined 3 demonstration datasets to train one ACT policy with LeRobot.', 'Built it solo in about 18 hours.'],
    result: 'Placed 4th at a robotics hackathon.',
    stack: 'LeRobot, PyTorch, ACT, SO-101', links: [['Hackathon entry', 'https://devspot.app/projects/884']],
  },
  {
    slug: 'gazebo', lead: true, title: 'Gazebo Online', badge: 'Live demo', when: 'Built in 3 days',
    text: 'A browser robot IDE: write C++ on one side, watch a live 3D robot on the other.',
    points: ['A C++-subset interpreter runs your code against a ROS2-style API.', 'Simulated 5-DOF arm, 360-degree LiDAR and occupancy-grid mapping.'],
    built: ['A C++-subset interpreter, with a watchdog that stops the simulated rover.', 'Forward and inverse kinematics for a simulated 5-DOF arm.', 'A 360-degree simulated LiDAR scan and occupancy-grid mapping.'],
    result: 'Built in 3 days, deployed live, and all in the browser.',
    stack: 'React, Three.js, React Three Fiber, Monaco Editor, Zustand, Vite', links: [['Demo', 'https://gazebo-online.vercel.app/'], ['Source', gh + 'GazeboOnline']],
  },
  {
    slug: 'agentic', title: 'Agentic pick-and-place', badge: 'Simulation', when: 'Dec 2026',
    text: 'A tool-calling agent that plans, verifies and recovers robot pick-and-place.',
    built: ['A tool-calling harness that plans, verifies and recovers SO-101 pick-and-place in MuJoCo simulation.'],
    result: 'Uses classical computer vision and inverse-kinematics primitives, with no policy training.',
    stack: 'Python, MuJoCo, LeRobot, Ollama, SO-101', links: [],
  },
  {
    slug: 'slip', title: 'Slip reflex for humanoid walking', badge: 'Simulation', when: 'Aug 2026',
    text: 'A slip-detection reflex for an RL humanoid walking policy on unexpected ice.',
    built: ['A reflex for a Unitree G1 policy, tested in a paired design in MuJoCo simulation (McNemar exact p = 0.0075).'],
    result: 'Cut falls on unanticipated ice from 46/60 to 34/60, with 0.0% false positives on dry ground across 81,039 contact-steps, in simulation.',
    stack: 'MuJoCo, PPO, Unitree G1, ONNX', links: [],
  },
];
export const lead = featured.filter(p => p.lead);

export const more = [
  { slug: 'slope', stack: 'MuJoCo, Unitree G1', title: 'LiDAR slope perception for a humanoid', badge: 'Simulation', when: 'Aug 2026', text: 'Routed a simulated Unitree G1 along the lowest-grade path, cutting peak along-track grade from 33.3° to 2.4° in MuJoCo simulation.', links: [] },
  { slug: 'food-data', stack: 'MuJoCo, SO-101', title: 'Food-manipulation data pipeline', badge: 'Simulation', when: 'Jul to Nov 2026', text: 'Tuned a scripted grasping expert to succeed on 96/100 episodes under full domain randomization in MuJoCo simulation, and cut demonstration collection time 2.4x.', links: [] },
  { slug: 'audit', stack: 'Isaac Lab, GitHub Actions', title: 'Open-source humanoid locomotion audit', when: 'Sep 2026', text: 'Audited the Asimov-1 Isaac Lab code, found an episode-reset bug in its motion-prior replay buffer, and built a GitHub Actions test workflow.', links: [['Fork', gh + 'isaac_asimov']] },
  { slug: 'hand-eye', stack: 'Python, OpenCV, Streamlit', title: 'Hand-eye calibration pipeline', when: 'Mar 2026', text: 'Solves AX=XB across robot poses on synthetic data, with a dashboard for reprojection and noise sensitivity.', links: [['Source', gh + 'Hand-Eye-Calibration-Pipeline']] },
  { slug: 'perception', stack: 'Three.js, ICP', title: '3D scene perception pipeline', badge: 'Live demo', when: '2025', text: 'Fuses multi-view depth into point clouds, registers them with point-to-plane ICP written from scratch, and meshes them in the browser.', links: [['Demo', 'https://uditkarth.github.io/DepthEstimationPipeline/'], ['Source', gh + 'DepthEstimationPipeline']] },
];
export const count = featured.length + more.length;

// `lead` groups are the ones on the scroll. The quick read links each skill to the work whose
// `stack` names it; `also` lists other spellings a stack uses,
// and a study's `shows` adds skills that are not part of its stack.
export const also = {
  'AWS CDK': 'CDK', 'Amazon Bedrock AgentCore': 'Bedrock AgentCore', 'Model Context Protocol (MCP)': 'MCP',
  MJX: 'MuJoCo MJX', 'JVM performance': 'JVM garbage collection', 'Lambda': 'AWS Lambda',
};
export const skills = [
  { name: 'Languages', lead: true, text: 'Python, TypeScript, Java, JavaScript, C++, Rust, OCaml, Haskell, HTML/CSS' },
  { name: 'Cloud and infrastructure', lead: true, text: 'AWS (Lambda, Step Functions, Kinesis, S3, DynamoDB, API Gateway, CloudWatch, STS), AWS CDK, CloudFormation, Docker' },
  { name: 'AI and agents', lead: true, text: 'Amazon Bedrock AgentCore, LangGraph, Model Context Protocol (MCP), LLM evals' },
  { name: 'Robot learning', lead: true, text: 'PyTorch, JAX, LeRobot, MuJoCo, MJX, Isaac Lab, ACT, SmolVLA, PPO, ROS/ROS2' },
  { name: 'Backend', text: 'Distributed systems, Node.js, Express, Flask, Akka, GraphQL, Kubernetes, JVM performance' },
  { name: 'Frontend', text: 'React, Next.js, Three.js, Tailwind, Vite' },
  { name: 'Tools', text: 'Puppeteer, GitHub Actions, pytest, OpenCV' },
];

export const posts = [
  ['What S1 says about in-context learning for robots', 'Aug 2026', garden + 'writings/in-context-robotics'],
  ['How JEPA became a control substrate for physical AI', 'Apr 2026', garden + 'writings/jepa'],
  ['How the π-series rebuilt the flow-matching VLA', 'Apr 2026', garden + 'writings/pi-series'],
];
