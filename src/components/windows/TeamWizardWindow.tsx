"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@react95/core/Button";
import ClassicSelect from "@/components/desktop/ClassicSelect";
import {
  applicants,
  evaluateAssignment,
  firstChoices,
  isComplete,
  moveApplicant,
  originalPrototype,
  researchAssignment,
  researchPaper,
  seatsPerTeam,
  skillLabels,
  teamMembers,
  teamProjects,
  type ApplicantId,
  type ProjectId,
  type TeamAssignment,
} from "./team-wizard-model";
import styles from "./team-wizard.module.css";

type Step = 0 | 1 | 2;
type PendingSwap = { applicant: ApplicantId; project: ProjectId };
type Evaluation = ReturnType<typeof evaluateAssignment>;

const headings = ["Project briefs", "Assign applicants", "Compare teams"] as const;
const research = evaluateAssignment(researchAssignment());
const totalRequired = teamProjects.reduce((sum, project) => sum + project.skills.length, 0);
const projectNames = { flood: teamProjects[0].name, repair: teamProjects[1].name };

function TeamResults({ title, result }: { title: string; result: Evaluation }) {
  return (
    <section className={styles.result} aria-label={title}>
      <h3>{title}</h3>
      <p className={styles.totals}>
        <strong>{result.coverage} of {totalRequired}</strong> required skills<br />
        <strong>{result.preferences} of {applicants.length}</strong> first choices
      </p>
      {result.teams.map(({ project, members, covered, missing, fit }) => (
        <article className={styles.teamResult} key={project.id}>
          <h4>{project.name}</h4>
          <p><strong>{covered.length} of {project.skills.length}</strong> required skills covered</p>
          <ul className={styles.skillResults} aria-label={`${project.name} required skills`}>
            {project.skills.map((skill) => (
              <li key={skill}>
                <span>{skillLabels[skill]}</span>
                <span className={missing.includes(skill) ? styles.missing : undefined}>
                  {missing.includes(skill) ? "Missing" : "Covered"}
                </span>
              </li>
            ))}
          </ul>
          <ul className={styles.members} aria-label={`${project.name} members`}>
            {members.map(({ id, name, preference }) => (
              <li key={id}>{name}{preference === project.id && <small>First choice</small>}</li>
            ))}
          </ul>
          <p className={styles.fit}>Prototype fit score {fit.toFixed(2)}</p>
        </article>
      ))}
    </section>
  );
}

function Comparison({ assignment }: { assignment: TeamAssignment }) {
  const yours = evaluateAssignment(assignment);
  const skillDifference = research.coverage - yours.coverage;
  const choiceDifference = yours.preferences - research.preferences;
  const skillSummary = skillDifference === 0
    ? "Both assignments cover the same number of required skills."
    : `${skillDifference > 0 ? "The research teams" : "Your teams"} cover ${Math.abs(skillDifference)} more required ${Math.abs(skillDifference) === 1 ? "skill" : "skills"}.`;
  const choiceSummary = choiceDifference === 0
    ? "Both assignments give the same number of people their first choice."
    : `${choiceDifference > 0 ? "Your teams" : "The research teams"} give ${Math.abs(choiceDifference)} more ${Math.abs(choiceDifference) === 1 ? "person" : "people"} their first choice.`;
  return (
    <>
      <p className={styles.summary}>{skillSummary} {choiceSummary}</p>
      <div className={styles.results}>
        <TeamResults title="Your assignment" result={yours} />
        <TeamResults title="Research proposal" result={research} />
      </div>
      <details className={styles.method}>
        <summary>How the research proposal works</summary>
        <p>Pair-Rounds gives Flood Alert Map its two highest-scoring available applicants, then does the same for Repair Café Toolkit. A second round fills both teams. The fit score adds WordNet 3.0 similarities between each applicant skill and each project requirement. Ties follow the applicant order shown in this wizard.</p>
        <p>The prototype does not use applicant preferences. We count first choices separately and count each required skill once when at least one member lists it. These measures let you compare the demo teams alongside the prototype’s fit score.</p>
        <p>
          <a href={researchPaper} target="_blank" rel="noreferrer">Read the paper</a>{" "}
          <a href={originalPrototype} target="_blank" rel="noreferrer">View the original Python code</a>
        </p>
      </details>
    </>
  );
}

export default function TeamWizardWindow() {
  const [step, setStep] = useState<Step>(0);
  const [assignment, setAssignment] = useState<TeamAssignment>({});
  const [pendingSwap, setPendingSwap] = useState<PendingSwap | null>(null);
  const [swapWith, setSwapWith] = useState<ApplicantId | "">("");
  const heading = useRef<HTMLHeadingElement>(null);
  const swapSelect = useRef<HTMLSelectElement>(null);
  const selectByApplicant = useRef<Partial<Record<ApplicantId, HTMLSelectElement | null>>>({});
  const focusHeading = useRef(false);
  const headingId = useId();
  const isReady = isComplete(assignment);
  const swappingFrom = pendingSwap && assignment[pendingSwap.applicant];
  const counts = {
    flood: teamMembers(assignment, "flood").length,
    repair: teamMembers(assignment, "repair").length,
  };

  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    if (pendingSwap) swapSelect.current?.focus();
  }, [pendingSwap]);

  function goTo(next: Step) {
    setPendingSwap(null);
    focusHeading.current = true;
    setStep(next);
  }

  function assign(applicant: ApplicantId, project?: ProjectId) {
    if (project && assignment[applicant] !== project && counts[project] === seatsPerTeam) {
      setSwapWith("");
      setPendingSwap({ applicant, project });
      return;
    }
    setPendingSwap(null);
    setAssignment((previous) => moveApplicant(previous, applicant, project));
  }

  function closeSwap(apply: boolean) {
    if (!pendingSwap) return;
    const { applicant, project } = pendingSwap;
    if (apply && swapWith) setAssignment((previous) => moveApplicant(previous, applicant, project, swapWith));
    setPendingSwap(null);
    selectByApplicant.current[applicant]?.focus();
  }

  return (
    <section className={styles.wizard} aria-labelledby={headingId}>
      <header className={styles.heading}>
        <p>Step {step + 1} of {headings.length}</p>
        <h2 id={headingId} ref={heading} tabIndex={-1}>{headings[step]}</h2>
      </header>
      <div className={styles.content}>
        {step === 0 && (
          <>
            <p>Assign eight fictional applicants to two four-person teams. Each project needs a different set of skills and each applicant has a first choice.</p>
            <div className={styles.briefs}>
              {teamProjects.map((project) => (
                <fieldset className={styles.brief} key={project.id}>
                  <legend>{project.name}</legend>
                  <p>{project.brief}</p>
                  <p><strong>{seatsPerTeam} seats</strong></p>
                  <p>Required skills</p>
                  <ul>{project.skills.map((skill) => <li key={skill}>{skillLabels[skill]}</li>)}</ul>
                </fieldset>
              ))}
            </div>
            <p>After assigning both teams, compare their skill coverage and first choices with the research proposal.</p>
          </>
        )}
        {step === 1 && (
          <>
            <div className={styles.assignmentIntro}>
              <p>Choose a project for each applicant. Moving someone into a full team opens a swap.</p>
              <Button type="button" onClick={() => { setPendingSwap(null); setAssignment(firstChoices()); }}>Use first choices</Button>
            </div>
            <div className={styles.seats} aria-label="Team seats">
              {teamProjects.map(({ id, name }) => <span key={id}>{name} <strong>{counts[id]} of {seatsPerTeam}</strong></span>)}
            </div>
            {pendingSwap && (
              <fieldset className={styles.swap}>
                <legend>Swap {applicants.find(({ id }) => id === pendingSwap.applicant)?.name} into {projectNames[pendingSwap.project]}</legend>
                <label htmlFor={`${headingId}-swap`}>Choose who moves out</label>
                <ClassicSelect
                  id={`${headingId}-swap`}
                  className={styles.select}
                  ref={swapSelect}
                  value={swapWith}
                  onChange={(event) => setSwapWith(event.currentTarget.value as ApplicantId | "")}
                  onKeyDown={(event) => { if (event.key === "Escape") closeSwap(false); }}
                >
                  <option value="">Choose an applicant</option>
                  {teamMembers(assignment, pendingSwap.project).map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
                </ClassicSelect>
                <p>{swappingFrom
                  ? `The other applicant moves to ${projectNames[swappingFrom]}.`
                  : "The other applicant becomes unassigned."}</p>
                <div className={styles.swapActions}>
                  <Button type="button" onClick={() => closeSwap(false)}>Cancel swap</Button>
                  <Button type="button" onClick={() => closeSwap(true)} disabled={!swapWith}>Swap</Button>
                </div>
              </fieldset>
            )}
            <ul className={styles.roster} aria-label="Applicants">
              {applicants.map(({ id, name, skills, preference }) => (
                <li className={styles.applicant} key={id}>
                  <div>
                    <strong>{name}</strong>
                    <p>{skills.map((skill) => skillLabels[skill]).join(" · ")}</p>
                    <p>First choice <span>{projectNames[preference]}</span></p>
                  </div>
                  <ClassicSelect
                    className={styles.select}
                    aria-label={`Assign ${name}`}
                    ref={(select) => { selectByApplicant.current[id] = select; }}
                    value={assignment[id] ?? ""}
                    onChange={(event) => {
                      const project = event.currentTarget.value as ProjectId | "";
                      assign(id, project || undefined);
                    }}
                  >
                    <option value="">Unassigned</option>
                    {teamProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}{counts[project.id] === seatsPerTeam && assignment[id] !== project.id ? " (swap)" : ""}
                      </option>
                    ))}
                  </ClassicSelect>
                </li>
              ))}
            </ul>
          </>
        )}
        {step === 2 && <Comparison assignment={assignment} />}
      </div>
      <footer className={styles.footer}>
        {step === 1 && <span role="status">{counts.flood + counts.repair} of {applicants.length} assigned</span>}
        <Button type="button" disabled={step === 0} onClick={() => goTo(step === 2 ? 1 : 0)}>Back</Button>
        {step === 0 && <Button type="button" onClick={() => goTo(1)}>Next</Button>}
        {step === 1 && <Button type="button" disabled={!isReady || Boolean(pendingSwap)} onClick={() => goTo(2)}>Compare teams</Button>}
        {step === 2 && <Button type="button" onClick={() => { setAssignment({}); goTo(0); }}>Start over</Button>}
      </footer>
    </section>
  );
}
