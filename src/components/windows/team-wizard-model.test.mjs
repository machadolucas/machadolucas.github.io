import assert from "node:assert/strict";
import test from "node:test";
import {
  applicants,
  evaluateAssignment,
  firstChoices,
  isComplete,
  moveApplicant,
  researchAssignment,
  seatsPerTeam,
  teamMembers,
  teamProjects,
} from "./team-wizard-model.ts";

const memberIds = (assignment, project) => teamMembers(assignment, project).map(({ id }) => id);

test("eight unique fictional applicants fill two four-seat projects at their first choices", () => {
  assert.equal(applicants.length, 8);
  assert.equal(new Set(applicants.map(({ id }) => id)).size, 8);
  assert.equal(teamProjects.length * seatsPerTeam, 8);
  assert.equal(isComplete({}), false);
  assert.equal(isComplete(firstChoices()), true);
  const result = evaluateAssignment(firstChoices());
  assert.equal(result.preferences, 8);
  assert.equal(result.coverage, 6);
  assert.deepEqual(result.teams.map(({ missing }) => missing), [["surveying"], ["design"]]);
});

test("full teams require an explicit valid swap, while open seats accept moves", () => {
  const start = firstChoices();
  assert.equal(moveApplicant(start, "aino", "flood"), start);
  assert.equal(moveApplicant(start, "aino", "flood", "liv"), start);
  const revised = moveApplicant(start, "aino", "flood", "tariq");
  assert.equal(revised.aino, "flood");
  assert.equal(revised.tariq, "repair");
  assert.equal(start.aino, "repair");
  assert.equal(isComplete(revised), true);
  assert.equal(evaluateAssignment(revised).preferences, 6);
  assert.equal(evaluateAssignment(revised).coverage, 8);
  const open = moveApplicant(revised, "liv");
  assert.equal(isComplete(open), false);
  assert.equal(isComplete(moveApplicant(open, "liv", "repair")), true);
});

test("an unassigned applicant can swap into a full team without adding a fifth seat", () => {
  const open = moveApplicant(firstChoices(), "aino");
  const revised = moveApplicant(open, "aino", "flood", "tariq");
  assert.equal(revised.aino, "flood");
  assert.equal(revised.tariq, undefined);
  assert.equal(teamMembers(revised, "flood").length, seatsPerTeam);
  assert.equal(isComplete(revised), false);
});

test("Pair-Rounds matches the pinned Python prototype with the WordNet 3.0 matrix", () => {
  // Invoked pair_heuristic_teams from upstream e58da986, preserving roster and
  // project order, with this demo's nltk.corpus.wordnet noun path similarities.
  const result = researchAssignment();
  assert.deepEqual(result, researchAssignment());
  assert.equal(isComplete(result), true);
  assert.deepEqual(memberIds(result, "flood"), ["aino", "samir", "mei", "rafa"]);
  assert.deepEqual(memberIds(result, "repair"), ["inez", "tariq", "liv", "noor"]);
  assert.deepEqual(Object.keys(result), ["rafa", "aino", "noor", "tariq", "samir", "mei", "inez", "liv"]);
  const metrics = evaluateAssignment(result);
  assert.equal(metrics.coverage, 8);
  assert.equal(metrics.preferences, 4);
  assert.ok(Math.abs(metrics.teams[0].fit - 11.076190476190478) < 1e-10);
  assert.ok(Math.abs(metrics.teams[1].fit - 10.226495726495726) < 1e-10);
});
