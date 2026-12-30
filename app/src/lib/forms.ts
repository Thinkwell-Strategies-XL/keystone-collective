// Application forms, moved over word for word from the current web app (js/app.js).
// opts "tiers" and "projOpts" are filled in at runtime from pricing and the project bank.
import type { MemberType } from "./data";

export type Opt = { v: string; t: string; d?: string; k?: string };
export type FieldDef = { id: string; label: string; type: "text" | "email" | "tel" | "url" | "select" | "textarea" | "cards" | "checks"; req?: boolean; ph?: string; opts?: string[] | Opt[] | "tiers" | "projOpts" };
export type StepDef = { l: string; h: string; kind?: "intro" | "review" | "done"; sub?: string; note?: string; bens?: [string, string][]; invoice?: boolean; keep?: boolean; fields?: FieldDef[] };
export type FlowDef = { title: string; side: { h: string; p: string; soft: boolean }[]; steps: StepDef[] };

export const FORMS: Record<MemberType, FlowDef> = {
  "company": {
    "title": "Sponsor a project",
    "side": [
      {
        "h": "What happens next",
        "p": "1. We confirm your project.\n2. Your mentors meet the host.\n3. The team starts in January, with weekly updates.",
        "soft": false
      },
      {
        "h": "Prefer to talk first?",
        "p": "Every company gets a 20-minute call before anything is signed.",
        "soft": true
      }
    ],
    "steps": [
      {
        "l": "Welcome",
        "h": "Sponsor a project. Meet the people who build it.",
        "kind": "intro",
        "sub": "Fund one semester of real work for a Louisville community group. Your employees mentor. You watch students work for a whole term before you ever post a job.",
        "bens": [
          [
            "A pipeline you have seen work",
            "Every student passed Hub Ready training, a skills check and an interview."
          ],
          [
            "Impact you can report",
            "An end-of-term report with outcomes, hours and photos."
          ],
          [
            "A business expense, not a gift",
            "Billed as workforce development. Gifts that need a charitable receipt go through our fiscal sponsor."
          ]
        ]
      },
      {
        "l": "Company",
        "h": "About your company",
        "fields": [
          {
            "id": "phone",
            "label": "Phone",
            "type": "tel"
          },
          {
            "id": "size",
            "label": "Company size",
            "type": "select",
            "req": true,
            "opts": [
              "1 to 49",
              "50 to 249",
              "250 to 999",
              "1,000 or more"
            ]
          },
          {
            "id": "budget",
            "label": "Where would this budget come from?",
            "type": "select",
            "opts": [
              "Talent and recruiting",
              "Community relations",
              "Foundation or giving",
              "Not sure yet"
            ]
          },
          {
            "id": "hire",
            "label": "Roles you hire for",
            "type": "textarea",
            "ph": "e.g. Software engineers, process engineers, analysts"
          }
        ]
      },
      {
        "l": "Membership",
        "h": "Choose a membership",
        "sub": "You can change this with the Hub team before you sign anything.",
        "note": "Pilot pricing. Each project also has a coordination fee and student stipends, shown on the review screen.",
        "fields": [
          {
            "id": "tier",
            "label": "Membership",
            "type": "cards",
            "req": true,
            "opts": "tiers"
          }
        ]
      },
      {
        "l": "Project",
        "h": "Pick a project",
        "sub": "Each one comes from a community group we have already reviewed.",
        "fields": [
          {
            "id": "project",
            "label": "Project",
            "type": "cards",
            "req": true,
            "opts": "projOpts"
          },
          {
            "id": "goals",
            "label": "Anything we should know about your goals?",
            "type": "textarea",
            "ph": "Skills you hire for, neighborhoods you care about…"
          }
        ]
      },
      {
        "l": "Terms",
        "h": "Your contribution terms",
        "sub": "Tell us any conditions on your support. Everything here goes into your sponsor agreement, and the Hub team confirms each term with you before anything is signed.",
        "note": "A charitable receipt only covers gifts made through our fiscal sponsor, not membership or coordination fees.",
        "keep": true,
        "fields": [
          {
            "id": "use",
            "label": "How can your contribution be used?",
            "type": "cards",
            "req": true,
            "opts": [
              {
                "v": "flex",
                "k": "Most flexible",
                "t": "Wherever it helps most",
                "d": "The Hub team places it with the best-fit project."
              },
              {
                "v": "focus",
                "k": "Focused",
                "t": "Within a focus I set",
                "d": "An area, neighborhood or group you name below."
              },
              {
                "v": "project",
                "k": "Restricted",
                "t": "Only the project I picked",
                "d": "Your funds go to that one project."
              }
            ]
          },
          {
            "id": "focus",
            "label": "Focus areas, neighborhoods or groups you want to support",
            "type": "textarea",
            "ph": "e.g. West End neighborhoods, first-generation students, food access"
          },
          {
            "id": "recog",
            "label": "How should we recognize you?",
            "type": "checks",
            "opts": [
              "Logo at the showcase and in the impact report",
              "Named as sponsor in project updates",
              "Keep our support anonymous"
            ]
          },
          {
            "id": "ip",
            "label": "Who should own the finished work?",
            "type": "select",
            "req": true,
            "opts": [
              "The host keeps it (standard)",
              "The host keeps it, and we get a license to reuse it",
              "We need to discuss this first"
            ]
          },
          {
            "id": "conf",
            "label": "Confidentiality",
            "type": "select",
            "req": true,
            "opts": [
              "No special needs",
              "Students sign an NDA before starting",
              "We need to discuss this first"
            ]
          },
          {
            "id": "report",
            "label": "Reporting you need",
            "type": "select",
            "req": true,
            "opts": [
              "Standard end-of-term impact report",
              "End-of-term report plus a mid-term check-in",
              "A custom report (describe it below)"
            ]
          },
          {
            "id": "pay",
            "label": "How would you like to pay?",
            "type": "select",
            "req": true,
            "opts": [
              "One invoice for the year",
              "An invoice each term",
              "Through our purchase order process"
            ]
          },
          {
            "id": "receipt",
            "label": "Do you need a charitable tax receipt for any part of this?",
            "type": "select",
            "req": true,
            "opts": [
              "No, this is a business expense",
              "Yes, for part of it",
              "Not sure"
            ]
          },
          {
            "id": "terms",
            "label": "Any other conditions or stipulations?",
            "type": "textarea",
            "ph": "e.g. Students must be 18 or older, approval before any public mention, no weekend work"
          }
        ]
      },
      {
        "l": "Mentors",
        "h": "Who will mentor the team?",
        "sub": "Plan on about 2 hours a week per mentor. Two mentors is usual.",
        "fields": [
          {
            "id": "m1name",
            "label": "Mentor 1 name",
            "type": "text",
            "req": true
          },
          {
            "id": "m1email",
            "label": "Mentor 1 email",
            "type": "email",
            "req": true
          },
          {
            "id": "m2name",
            "label": "Mentor 2 name",
            "type": "text"
          },
          {
            "id": "m2email",
            "label": "Mentor 2 email",
            "type": "email"
          },
          {
            "id": "extras",
            "label": "Your team can also",
            "type": "checks",
            "opts": [
              "Host one site visit for the student team",
              "Join the end-of-term showcase panel",
              "Interview students from the project for open roles"
            ]
          }
        ]
      },
      {
        "l": "Review",
        "h": "Review and send",
        "kind": "review",
        "sub": "Nothing is charged today. The Hub team confirms your project, then sends the agreement and invoice.",
        "invoice": true,
        "fields": [
          {
            "id": "agree",
            "label": "Before you send",
            "type": "checks",
            "req": true,
            "opts": [
              "I have authority to start a sponsorship for my company",
              "I understand this is a business expense and not a charitable gift"
            ]
          }
        ]
      },
      {
        "l": "Done",
        "h": "You are in. Welcome to the Collective.",
        "kind": "done",
        "sub": "The Hub team will reach out within 3 business days to confirm your project and introduce your mentors to the host."
      }
    ]
  },
  "university": {
    "title": "Become a university partner",
    "side": [
      {
        "h": "What partners get",
        "p": "A campus view: which students are Hub Ready, which projects they are on, and who hired them.",
        "soft": false
      },
      {
        "h": "Year one",
        "p": "No fee. Your in-kind support is your share.",
        "soft": true
      }
    ],
    "steps": [
      {
        "l": "Welcome",
        "h": "Give your students real community projects.",
        "kind": "intro",
        "sub": "Partner universities share the opportunity with students and get placement data and employer ties back. In year one there is no fee: you contribute in kind.",
        "bens": [
          [
            "In kind in year one",
            "No fee during the pilot. You bring what you already have: credit, expertise, space or materials."
          ],
          [
            "Outcomes you can report",
            "Placements, employer contacts and community hours per student."
          ],
          [
            "Light lift for your staff",
            "We find projects and sponsors and run training, matching and check-ins."
          ]
        ]
      },
      {
        "l": "Office",
        "h": "Your office",
        "fields": [
          {
            "id": "unit",
            "label": "Department or office",
            "type": "text",
            "req": true,
            "ph": "e.g. Career Center"
          },
          {
            "id": "phone",
            "label": "Phone",
            "type": "tel"
          }
        ]
      },
      {
        "l": "Students",
        "h": "How could students take part?",
        "sub": "Pick everything that could work. Nothing here is a commitment.",
        "fields": [
          {
            "id": "modes",
            "label": "Ways to take part",
            "type": "checks",
            "req": true,
            "opts": [
              "Paid stipend, outside of class",
              "Course credit through a capstone or service-learning course",
              "Co-op or internship hours",
              "Student organization project"
            ]
          },
          {
            "id": "count",
            "label": "Students you could share this with each semester",
            "type": "select",
            "req": true,
            "opts": [
              "Up to 10",
              "10 to 25",
              "25 to 50",
              "50 or more"
            ]
          },
          {
            "id": "faculty",
            "label": "Faculty contact (optional)",
            "type": "text",
            "ph": "Name and email"
          }
        ]
      },
      {
        "l": "Contribution",
        "h": "What could you bring to the table?",
        "sub": "In year one there is no fee. Your in-kind support is your share. Pick what is realistic; nothing here is a commitment yet.",
        "fields": [
          {
            "id": "inkind",
            "label": "In-kind support",
            "type": "checks",
            "req": true,
            "opts": [
              "Course credit for students",
              "Faculty or staff time: mentoring, reviews or expertise",
              "Space: classrooms, labs or a makerspace",
              "Equipment or materials",
              "A room for the end-of-term showcase"
            ]
          },
          {
            "id": "inkindnote",
            "label": "Details (optional)",
            "type": "textarea",
            "ph": "e.g. two hours a month from a faculty advisor, lab access on Fridays"
          }
        ]
      },
      {
        "l": "Terms",
        "h": "Partnership terms",
        "sub": "A short memorandum of understanding, not a contract. It covers student conduct, data sharing, insurance and your in-kind support in year one. Your counsel reviews it before anyone signs.",
        "fields": [
          {
            "id": "next",
            "label": "What would you like next?",
            "type": "checks",
            "req": true,
            "opts": [
              "Send the MOU to my office for review",
              "We need an IRB or data-use review first",
              "Set up a call with the Hub team"
            ]
          },
          {
            "id": "notes",
            "label": "Anything else?",
            "type": "textarea"
          }
        ]
      },
      {
        "l": "Review",
        "h": "Check and send",
        "kind": "review"
      },
      {
        "l": "Done",
        "h": "Thank you. We will be in touch this week.",
        "kind": "done",
        "sub": "The Hub team will send the MOU and book a call with your office."
      }
    ]
  },
  "community": {
    "title": "Apply to host a project",
    "side": [
      {
        "h": "How we score",
        "p": "Five parts, 4 points each: a clear problem, real need, a weekly contact, a safe setting, and a result students can finish in one term.",
        "soft": false
      },
      {
        "h": "Always free",
        "p": "Community groups never pay to host.",
        "soft": true
      }
    ],
    "steps": [
      {
        "l": "Welcome",
        "h": "Bring a real problem. Get a team for a semester.",
        "kind": "intro",
        "sub": "Community groups host projects for free. A sponsoring company covers your seat, and 2 to 4 trained students build it.",
        "bens": [
          [
            "Free for you, always",
            "Your seat is paid for by a company sponsor."
          ],
          [
            "Skilled, supported students",
            "Every student is Hub Ready, and our team checks in weekly."
          ],
          [
            "You keep what gets built",
            "Code, designs and documents are yours at the end of the term."
          ]
        ]
      },
      {
        "l": "Organization",
        "h": "Your organization",
        "fields": [
          {
            "id": "otype",
            "label": "Type",
            "type": "select",
            "req": true,
            "opts": [
              "501(c)(3) nonprofit",
              "School or district",
              "Faith-based group",
              "Neighborhood association",
              "Other"
            ]
          },
          {
            "id": "phone",
            "label": "Phone",
            "type": "tel"
          },
          {
            "id": "zip",
            "label": "ZIP code",
            "type": "text",
            "req": true
          },
          {
            "id": "web",
            "label": "Website",
            "type": "url",
            "ph": "https://"
          }
        ]
      },
      {
        "l": "Problem",
        "h": "What are you up against?",
        "sub": "You don’t need a project in mind. Tell us what you see, and we’ll shape it into one together.",
        "note": "Not sure what you need? That’s normal. Your insight into the problem is the most useful part. The Hub team turns it into a project brief with you.",
        "keep": true,
        "fields": [
          {
            "id": "clarity",
            "label": "Where are you starting from?",
            "type": "cards",
            "req": true,
            "opts": [
              {
                "v": "idea",
                "k": "We have an idea",
                "t": "We know what we need",
                "d": "Tell us the problem and the fix you have in mind."
              },
              {
                "v": "problem",
                "k": "Most groups start here",
                "t": "We know the problem, not the fix",
                "d": "Share what you see. The Hub team runs a short scoping call with you."
              }
            ]
          },
          {
            "id": "problem",
            "label": "What is the problem?",
            "type": "textarea",
            "req": true,
            "ph": "e.g. We run out of the wrong food every month, and nobody knows until the shelves are empty."
          },
          {
            "id": "who",
            "label": "Who does it affect, and how?",
            "type": "textarea",
            "ph": "e.g. About 300 families a week, and the volunteers who restock"
          },
          {
            "id": "tried",
            "label": "What have you tried so far?",
            "type": "textarea",
            "ph": "e.g. A paper sign-out sheet and a shared spreadsheet that nobody updates"
          },
          {
            "id": "result",
            "label": "If this went well, what would be different by the end of the term?",
            "type": "textarea",
            "ph": "Not sure yet? Leave it blank. We’ll work it out with you."
          },
          {
            "id": "area",
            "label": "Closest area",
            "type": "select",
            "req": true,
            "opts": [
              "Software or data",
              "Engineering or making",
              "Business or operations",
              "Design or marketing",
              "Not sure"
            ]
          }
        ]
      },
      {
        "l": "Capacity",
        "h": "Can you support a team?",
        "sub": "Honest answers get better matches.",
        "fields": [
          {
            "id": "contact",
            "label": "Who will meet the students each week?",
            "type": "select",
            "req": true,
            "opts": [
              "A staff member",
              "A board member or volunteer",
              "Not sure yet"
            ]
          },
          {
            "id": "hours",
            "label": "Hours a week you can give",
            "type": "select",
            "req": true,
            "opts": [
              "About 1 hour",
              "2 to 3 hours",
              "More than 3 hours"
            ]
          },
          {
            "id": "flags",
            "label": "Check any that apply",
            "type": "checks",
            "opts": [
              "Students would work with children under 18",
              "Students would see private client data",
              "We can host students on site"
            ]
          }
        ]
      },
      {
        "l": "Review",
        "h": "Check and send",
        "kind": "review",
        "sub": "Every application is scored on the same five-part rubric.",
        "note": "If students will work with children, they complete a background check and safeguarding training before day one.",
        "fields": [
          {
            "id": "agree",
            "label": "Before you send",
            "type": "checks",
            "req": true,
            "opts": [
              "The information here is accurate",
              "We agree to the host guidelines and safeguarding policy",
              "Sponsors may see a short description of our project"
            ]
          }
        ]
      },
      {
        "l": "Done",
        "h": "Application received.",
        "kind": "done",
        "sub": "You will hear from the Hub team within 10 business days. Approved projects join the project bank, where sponsors choose them or we match them."
      }
    ]
  },
  "student": {
    "title": "Get Hub Ready",
    "side": [
      {
        "h": "The Hub Ready path",
        "p": "Training, then a skills check, then a short interview. Once you pass, you stay Hub Ready for a year.",
        "soft": false
      },
      {
        "h": "You never pay",
        "p": "You are only matched to projects that are already funded.",
        "soft": true
      }
    ],
    "steps": [
      {
        "l": "Welcome",
        "h": "Do paid, real work that counts.",
        "kind": "intro",
        "sub": "Join a small team building something real for a Louisville community group. Get paid or earn credit, and get seen by local employers.",
        "bens": [
          [
            "Paid or for credit",
            "Stipends come from the sponsor and go straight to you."
          ],
          [
            "A finished project for your résumé",
            "Real work, a mentor reference and a public showcase."
          ],
          [
            "Employers watch you work",
            "Sponsors meet you through the project, not a pile of résumés."
          ]
        ]
      },
      {
        "l": "School",
        "h": "Your studies",
        "fields": [
          {
            "id": "year",
            "label": "Year",
            "type": "select",
            "req": true,
            "opts": [
              "First year",
              "Second year",
              "Third year",
              "Fourth year",
              "Graduate"
            ]
          },
          {
            "id": "major",
            "label": "Major",
            "type": "text",
            "req": true
          },
          {
            "id": "phone",
            "label": "Phone",
            "type": "tel"
          }
        ]
      },
      {
        "l": "Track",
        "h": "Pick your track",
        "sub": "You take a short skills check for it later: about 40 minutes, open notes.",
        "fields": [
          {
            "id": "track",
            "label": "Track",
            "type": "cards",
            "req": true,
            "opts": [
              {
                "v": "software",
                "t": "Software and data",
                "d": "Apps, dashboards, databases"
              },
              {
                "v": "engineering",
                "t": "Engineering and making",
                "d": "Prototypes, CAD, hardware"
              },
              {
                "v": "business",
                "t": "Business and operations",
                "d": "Process, research, finance"
              },
              {
                "v": "design",
                "t": "Design and media",
                "d": "UX, brand, video"
              }
            ]
          },
          {
            "id": "skills",
            "label": "Tools or skills you already use",
            "type": "textarea",
            "ph": "e.g. Python, Excel, SolidWorks, Figma"
          }
        ]
      },
      {
        "l": "Reference",
        "h": "Who can vouch for you?",
        "sub": "A professor, advisor or past employer. We ask them one short question.",
        "fields": [
          {
            "id": "refname",
            "label": "Reference name",
            "type": "text",
            "req": true
          },
          {
            "id": "refemail",
            "label": "Reference email",
            "type": "email",
            "req": true
          },
          {
            "id": "refrel",
            "label": "How do they know you?",
            "type": "select",
            "req": true,
            "opts": [
              "Professor or instructor",
              "Advisor",
              "Employer or supervisor",
              "Other"
            ]
          }
        ]
      },
      {
        "l": "Availability",
        "h": "Your availability",
        "fields": [
          {
            "id": "term",
            "label": "When can you start?",
            "type": "select",
            "req": true,
            "opts": [
              "Spring 2027",
              "Summer 2027",
              "Fall 2027"
            ]
          },
          {
            "id": "pay",
            "label": "How would you like to take part?",
            "type": "select",
            "req": true,
            "opts": [
              "Paid stipend",
              "Course credit",
              "Either"
            ]
          },
          {
            "id": "hours",
            "label": "Hours you can give each week",
            "type": "select",
            "req": true,
            "opts": [
              "5 to 7 hours",
              "8 to 10 hours",
              "It depends on the week"
            ]
          },
          {
            "id": "commit",
            "label": "Commitment",
            "type": "checks",
            "req": true,
            "opts": [
              "I can stay with my team for the full semester"
            ]
          }
        ]
      },
      {
        "l": "Review",
        "h": "Check and send",
        "kind": "review"
      },
      {
        "l": "Done",
        "h": "You are on the Hub Ready path.",
        "kind": "done",
        "sub": "Next we send your three training modules and a link to book a 15-minute interview. Once you finish, you join the student pool."
      }
    ]
  }
};
