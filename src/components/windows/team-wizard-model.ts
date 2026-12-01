export const seatsPerTeam = 4;

export const skillLabels = {
  cartography: "Cartography",
  statistics: "Statistics",
  surveying: "Surveying",
  communication: "Communication",
  safety: "Safety",
  material: "Materials",
  design: "Design",
  teaching: "Teaching",
} as const;

type Skill = keyof typeof skillLabels;

export const teamProjects = [
  {
    id: "flood",
    name: "Flood Alert Map",
    brief: "Build a neighborhood map that turns field measurements and river data into evacuation alerts residents can understand.",
    skills: ["cartography", "statistics", "surveying", "communication"],
  },
  {
    id: "repair",
    name: "Repair Café Toolkit",
    brief: "Design a portable repair station and teach community volunteers to use it safely with everyday tools and materials.",
    skills: ["safety", "material", "design", "teaching"],
  },
] as const;

export type ProjectId = typeof teamProjects[number]["id"];
type Project = typeof teamProjects[number];

export const applicants = [
  { id: "aino", name: "Aino Lehto", skills: ["cartography", "surveying"], preference: "repair" },
  { id: "samir", name: "Samir Okafor", skills: ["statistics", "communication"], preference: "flood" },
  { id: "mei", name: "Mei Tan", skills: ["cartography", "statistics"], preference: "flood" },
  { id: "rafa", name: "Rafa Costa", skills: ["surveying", "communication"], preference: "repair" },
  { id: "inez", name: "Inez Navarro", skills: ["safety", "teaching"], preference: "repair" },
  { id: "tariq", name: "Tariq Nasser", skills: ["material", "design"], preference: "flood" },
  { id: "liv", name: "Liv Nyman", skills: ["safety", "material"], preference: "repair" },
  { id: "noor", name: "Noor Haddad", skills: ["design", "teaching"], preference: "flood" },
] as const satisfies readonly { id: string; name: string; skills: readonly Skill[]; preference: ProjectId }[];

type Applicant = typeof applicants[number];
export type ApplicantId = Applicant["id"];
export type TeamAssignment = Readonly<Partial<Record<ApplicantId, ProjectId>>>;

export const originalPrototype = "https://github.com/machadolucas/Team-Recommender/blob/e58da986354646ab4b853403a823909f56d0e093/main.py#L180-L206";
export const researchPaper = "https://doi.org/10.1145/3350546.3352533";

export function teamMembers(assignment: TeamAssignment, project: ProjectId) {
  return applicants.filter((applicant) => assignment[applicant.id] === project);
}

export function isComplete(assignment: TeamAssignment) {
  return teamProjects.every(({ id }) => teamMembers(assignment, id).length === seatsPerTeam);
}

export function firstChoices(): TeamAssignment {
  return Object.fromEntries(applicants.map(({ id, preference }) => [id, preference]));
}

export function moveApplicant(
  assignment: TeamAssignment,
  applicant: ApplicantId,
  project?: ProjectId,
  swapWith?: ApplicantId,
): TeamAssignment {
  const previous = assignment[applicant];
  if (previous === project) return assignment;
  if (project && teamMembers(assignment, project).length >= seatsPerTeam) {
    if (!swapWith || assignment[swapWith] !== project) return assignment;
    return { ...assignment, [applicant]: project, [swapWith]: previous };
  }
  return { ...assignment, [applicant]: project };
}

// WordNet 3.0 noun .n.01 path similarities for the eight demo terms, in
// skillLabels order. The original implementation uses NLTK's path_similarity;
// each denominator is the shortest path length plus one. Keeping the finite
// matrix here makes the prototype run reproducibly offline.
const similarityDenominator: Record<Skill, readonly number[]> = {
  cartography: [1, 14, 7, 5, 11, 11, 8, 9],
  statistics: [14, 1, 14, 12, 14, 14, 15, 16],
  surveying: [7, 14, 1, 5, 11, 11, 6, 7],
  communication: [5, 12, 5, 1, 9, 9, 6, 7],
  safety: [11, 14, 11, 9, 1, 9, 12, 13],
  material: [11, 14, 11, 9, 9, 1, 12, 13],
  design: [8, 15, 6, 6, 12, 12, 1, 8],
  teaching: [9, 16, 7, 7, 13, 13, 8, 1],
};
const skillOrder = Object.keys(skillLabels) as Skill[];

function researchFit(applicant: Applicant, project: Project) {
  return project.skills.reduce((score, requirement) => (
    score + applicant.skills.reduce((subtotal, skill) => (
      subtotal + 1 / similarityDenominator[skill][skillOrder.indexOf(requirement)]
    ), 0)
  ), 0);
}

export function researchAssignment(): TeamAssignment {
  // The published prototype's Pair-Rounds method. In each round it picks the
  // top two available people for each project in order, never reusing anyone.
  const available: Applicant[] = [...applicants];
  const assignment: Partial<Record<ApplicantId, ProjectId>> = {};
  for (let round = 0; round < seatsPerTeam / 2; round++) {
    for (const project of teamProjects) {
      for (let pick = 0; pick < 2; pick++) {
        let bestIndex = 0;
        let bestScore = researchFit(available[0], project);
        for (let index = 1; index < available.length; index++) {
          const score = researchFit(available[index], project);
          if (score > bestScore) {
            bestIndex = index;
            bestScore = score;
          }
        }
        const [chosen] = available.splice(bestIndex, 1);
        assignment[chosen.id] = project.id;
      }
    }
  }
  return assignment;
}

export function evaluateAssignment(assignment: TeamAssignment) {
  const teams = teamProjects.map((project) => {
    const members = teamMembers(assignment, project.id);
    const skills = new Set<Skill>(members.flatMap((member) => [...member.skills]));
    const covered = project.skills.filter((skill) => skills.has(skill));
    return {
      project,
      members,
      covered,
      missing: project.skills.filter((skill) => !skills.has(skill)),
      fit: members.reduce((sum, member) => sum + researchFit(member, project), 0),
    };
  });
  return {
    teams,
    coverage: teams.reduce((sum, team) => sum + team.covered.length, 0),
    preferences: applicants.filter(({ id, preference }) => assignment[id] === preference).length,
  };
}
