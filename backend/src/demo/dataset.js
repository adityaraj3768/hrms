/**
 * Deterministic fixture data, in Zoho Recruit's *record* shape.
 *
 * The point of matching Zoho's shape exactly — `Posting_Title`, `Candidate_Status`,
 * `Created_Time`, `{id, name}` lookups — is that demo mode exercises the real
 * mappers, criteria evaluation and aggregation code. Switching to a live Zoho
 * org changes where records come from and nothing else, so a bug in the mapping
 * layer shows up here rather than only in production.
 */

/** mulberry32 — small, seeded, and identical across runs so demos are stable. */
function rng(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = rng(20250614)

const pickFrom = (list) => list[Math.floor(random() * list.length)]

/** Zoho ids are 18-19 digit strings; keeping that shape avoids type surprises. */
const id = (prefix, index) => `${prefix}${String(index).padStart(6, '0')}`

const FIRST_NAMES = [
  'Rahul', 'Amit', 'Priya', 'Suresh', 'Kavita', 'Neha', 'Vikram', 'Anjali', 'Rohit', 'Sneha',
  'Arjun', 'Meera', 'Karthik', 'Divya', 'Sanjay', 'Pooja', 'Manish', 'Ritu', 'Aditya', 'Shreya',
  'Nikhil', 'Ananya', 'Rajesh', 'Isha', 'Gaurav', 'Swati', 'Deepak', 'Tanvi', 'Harsh', 'Lakshmi',
]

const LAST_NAMES = [
  'Sharma', 'Kumar', 'Singh', 'Yadav', 'Joshi', 'Verma', 'Patel', 'Reddy', 'Nair', 'Gupta',
  'Mehta', 'Iyer', 'Chopra', 'Desai', 'Bose', 'Rao', 'Malhotra', 'Pillai', 'Banerjee', 'Kaur',
]

const CITIES = [
  ['Noida', 'Uttar Pradesh'],
  ['Delhi', 'Delhi'],
  ['Bangalore', 'Karnataka'],
  ['Pune', 'Maharashtra'],
  ['Hyderabad', 'Telangana'],
  ['Mumbai', 'Maharashtra'],
  ['Chennai', 'Tamil Nadu'],
  ['Gurugram', 'Haryana'],
]

const SOURCES = [
  'LinkedIn', 'LinkedIn', 'LinkedIn', 'LinkedIn',
  'Naukri', 'Naukri', 'Naukri',
  'Indeed', 'Indeed',
  'Company Website',
  'Employee Referral',
]

/** Weighted so the funnel narrows the way a real pipeline does. */
const STATUSES = [
  'New', 'New', 'New', 'New', 'New', 'New', 'Waiting for Evaluation', 'Contacted',
  'Qualified', 'Qualified', 'Screening',
  'Interview Scheduled', 'Interviewed',
  'Offer Made',
  'Hired',
  'Rejected', 'Rejected', 'Rejected', 'Rejected', 'Junk Candidate',
]

const SKILLS = [
  'Java', 'Spring Boot', 'SQL', 'REST API', 'Python', 'Microservices', 'AWS', 'Docker', 'Git',
  'PostgreSQL', 'React', 'TypeScript', 'Node.js', 'Kubernetes', 'Figma', 'Terraform', 'Redis',
  'GraphQL', 'Kafka', 'CI/CD',
]

const JOB_SEEDS = [
  ['Software Engineer', 'Engineering', 'Noida', 'Uttar Pradesh', 'Full Time', 'In-progress', '2 - 4 Years'],
  ['Backend Developer', 'Engineering', 'Delhi', 'Delhi', 'Full Time', 'In-progress', '3 - 6 Years'],
  ['UI/UX Designer', 'Product', 'Bangalore', 'Karnataka', 'Full Time', 'In-progress', '2 - 5 Years'],
  ['DevOps Engineer', 'Engineering', 'Pune', 'Maharashtra', 'Full Time', 'Waiting for approval', '4 - 7 Years'],
  ['QA Engineer', 'Engineering', 'Hyderabad', 'Telangana', 'Full Time', 'In-progress', '2 - 4 Years'],
  ['HR Executive', 'Human Resources', 'Noida', 'Uttar Pradesh', 'Full Time', 'Filled', '1 - 3 Years'],
  ['Data Analyst', 'Analytics', 'Bangalore', 'Karnataka', 'Full Time', 'In-progress', '2 - 5 Years'],
  ['Product Manager', 'Product', 'Mumbai', 'Maharashtra', 'Full Time', 'On-Hold', '5 - 8 Years'],
  ['Frontend Engineer', 'Engineering', 'Gurugram', 'Haryana', 'Full Time', 'In-progress', '2 - 5 Years'],
  ['Technical Recruiter', 'Human Resources', 'Delhi', 'Delhi', 'Contract', 'Waiting for approval', '1 - 4 Years'],
  ['Site Reliability Engineer', 'Engineering', 'Chennai', 'Tamil Nadu', 'Full Time', 'In-progress', '4 - 8 Years'],
  ['Business Analyst', 'Analytics', 'Pune', 'Maharashtra', 'Full Time', 'Cancelled', '3 - 6 Years'],
]

const OWNER = { id: '568998000000277007', name: 'Admin HR' }

const DAY = 86_400_000

function isoDaysAgo(days, hour = 10, minute = 30) {
  const date = new Date(Date.now() - days * DAY)
  date.setUTCHours(hour, minute, 0, 0)
  return date.toISOString().replace(/\.\d{3}Z$/, '+00:00')
}

function dateDaysAgo(days) {
  return new Date(Date.now() - days * DAY).toISOString().slice(0, 10)
}

function buildJobs() {
  return JOB_SEEDS.map((seed, index) => {
    const [title, department, city, state, type, status, experience] = seed
    const openedDaysAgo = 15 + index * 4

    return {
      id: id('5689980000012', index + 1),
      Posting_Title: title,
      Job_Opening_ID: `JOB-${1001 + index}`,
      Job_Opening_Status: status,
      Department_Name: department,
      Job_Type: type,
      City: city,
      State: state,
      Country: 'India',
      Work_Experience: experience,
      Number_of_Positions: 1 + Math.floor(random() * 3),
      Salary: `₹${8 + index} - ${14 + index} LPA`,
      Job_Description: `We are hiring a ${title} to join the ${department} team.`,
      Required_Skills: SKILLS.slice(index % 6, (index % 6) + 5).join(', '),
      Assigned_Recruiter: OWNER,
      Owner: OWNER,
      Date_Opened: dateDaysAgo(openedDaysAgo),
      Target_Date: dateDaysAgo(-30 + index),
      Created_Time: isoDaysAgo(openedDaysAgo + 1, 9, 0),
      Modified_Time: isoDaysAgo(index % 7, 16, 45),
      No_of_Candidates_Associated: 0,
      No_of_Candidates_Hired: 0,
      Remote_Job: index % 5 === 0,
    }
  })
}

function buildCandidates(jobs, count) {
  // The five people the Stitch screens name, so the demo matches the design.
  const featured = [
    ['Rahul', 'Sharma', 'Software Engineer', 'LinkedIn', 'Qualified', 0],
    ['Amit', 'Kumar', 'Backend Developer', 'Naukri', 'New', 1],
    ['Priya', 'Singh', 'UI/UX Designer', 'Indeed', 'Interview Scheduled', 2],
    ['Suresh', 'Yadav', 'DevOps Engineer', 'LinkedIn', 'New', 3],
    ['Kavita', 'Joshi', 'QA Engineer', 'Naukri', 'Rejected', 4],
  ]

  const candidates = []

  for (let index = 0; index < count; index += 1) {
    const seed = featured[index]
    const first = seed ? seed[0] : pickFrom(FIRST_NAMES)
    const last = seed ? seed[1] : pickFrom(LAST_NAMES)
    const title = seed ? seed[2] : pickFrom(JOB_SEEDS)[0]
    const source = seed ? seed[3] : pickFrom(SOURCES)
    const status = seed ? seed[4] : pickFrom(STATUSES)

    const [city, state] = CITIES[index % CITIES.length]
    const createdDaysAgo = seed ? index : Math.floor(random() * 58)
    const experience = Math.round((1 + random() * 8) * 10) / 10

    const skillCount = 4 + Math.floor(random() * 6)
    const start = Math.floor(random() * (SKILLS.length - skillCount))

    candidates.push({
      id: id('5689980000017', index + 1),
      First_Name: first,
      Last_Name: last,
      Full_Name: `${first} ${last}`,
      Email: `${first}.${last}${index > 4 ? index : ''}@email.com`.toLowerCase(),
      Phone: `+91 9${String(8000000000 + index * 137).slice(0, 9)}`,
      Candidate_Status: status,
      Source: source,
      Current_Job_Title: title,
      Current_Employer: pickFrom(['Infosys', 'TCS', 'Wipro', 'Zoho', 'Freshworks', 'Razorpay']),
      City: city,
      State: state,
      Country: 'India',
      Experience_in_Years: experience,
      Skill_Set: SKILLS.slice(start, start + skillCount).join(', '),
      Highest_Qualification_Held: pickFrom(['B.Tech', 'M.Tech', 'MCA', 'B.E.', 'MBA']),
      Expected_Salary: `₹${10 + Math.floor(random() * 20)} LPA`,
      Candidate_ID: `CAND-${1001 + index}`,
      LinkedIn__s: `https://www.linkedin.com/in/${first}-${last}`.toLowerCase(),
      Candidate_Owner: OWNER,
      Created_Time: isoDaysAgo(createdDaysAgo, 9 + (index % 9), (index * 7) % 60),
      Modified_Time: isoDaysAgo(Math.max(0, createdDaysAgo - 2), 15, 20),
    })
  }

  return candidates
}

/**
 * Associations are their own table in Recruit, not a field on either record —
 * modelling them that way keeps the demo honest about what `/associate` returns.
 */
function buildAssociations(jobs, candidates) {
  const links = []

  candidates.forEach((candidate, index) => {
    const primary = jobs[index % jobs.length]
    links.push({
      jobId: primary.id,
      candidateId: candidate.id,
      status: candidate.Candidate_Status,
      createdTime: candidate.Created_Time,
    })

    // Roughly a fifth of candidates sit in a second pipeline.
    if (index % 5 === 0) {
      const secondary = jobs[(index + 3) % jobs.length]
      if (secondary.id !== primary.id) {
        links.push({
          jobId: secondary.id,
          candidateId: candidate.id,
          status: 'New',
          createdTime: candidate.Created_Time,
        })
      }
    }
  })

  for (const job of jobs) {
    const associated = links.filter((link) => link.jobId === job.id)
    job.No_of_Candidates_Associated = associated.length
    job.No_of_Candidates_Hired = associated.filter((link) => link.status === 'Hired').length
  }

  return links
}

function buildNotes(candidates) {
  return candidates.slice(0, 40).flatMap((candidate, index) => [
    {
      id: id('5689980000019', index * 2 + 1),
      Note_Title: 'Screening call',
      Note_Content: `Spoke with ${candidate.First_Name}. Currently at ${candidate.Current_Employer}, notice period 30 days.`,
      Parent_Id: { id: candidate.id, name: candidate.Full_Name },
      se_module: 'Candidates',
      Created_By: OWNER,
      Created_Time: candidate.Created_Time,
    },
    {
      id: id('5689980000019', index * 2 + 2),
      Note_Title: 'Resume review',
      Note_Content: `Strong on ${candidate.Skill_Set.split(', ').slice(0, 2).join(' and ')}.`,
      Parent_Id: { id: candidate.id, name: candidate.Full_Name },
      se_module: 'Candidates',
      Created_By: OWNER,
      Created_Time: candidate.Modified_Time,
    },
  ])
}

function buildAttachments(candidates) {
  return candidates.map((candidate, index) => ({
    id: id('5689980000021', index + 1),
    parentId: candidate.id,
    File_Name: `${candidate.First_Name}_${candidate.Last_Name}_Resume.pdf`,
    Size: 148_000 + index * 311,
    Created_Time: candidate.Created_Time,
    Modified_Time: candidate.Modified_Time,
    Owner: OWNER,
  }))
}

export function buildDataset({ candidateCount = 148 } = {}) {
  const jobs = buildJobs()
  const candidates = buildCandidates(jobs, candidateCount)
  const associations = buildAssociations(jobs, candidates)

  return {
    jobs,
    candidates,
    associations,
    notes: buildNotes(candidates),
    attachments: buildAttachments(candidates),
    owner: OWNER,
  }
}
