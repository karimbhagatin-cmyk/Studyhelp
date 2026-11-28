import { ComponentRegistry } from "../../../components/ComponentRegistry.js";

export const studyhelpComponents = new ComponentRegistry({
  appId: "studyhelp",
  definitions: [
    {
      type: "LearningQuestionPanel", title: "Question", category: "learning",
      description: "The active question or learning prompt.",
      minWidth: 320, minHeight: 220, defaultWidth: 560, defaultHeight: 420,
      properties: {
        subject: { type: "string", required: true },
        topic: { type: "string" },
        showDifficulty: { type: "boolean" },
      },
      defaultProperties: { subject: "General", topic: "", showDifficulty: true },
      tags: ["question", "practice", "study"],
    },
    {
      type: "TutorExplanationPanel", title: "Tutor explanation", category: "learning",
      description: "Step-by-step explanation and follow-up discussion.",
      minWidth: 320, minHeight: 220, defaultWidth: 520, defaultHeight: 420,
      properties: {
        responseStyle: { type: "string", enum: ["guided", "concise", "detailed"] },
        showWorkedSteps: { type: "boolean" },
      },
      defaultProperties: { responseStyle: "guided", showWorkedSteps: true },
      tags: ["tutor", "explanation", "help"],
    },
    {
      type: "HintPanel", title: "Hints", category: "learning",
      description: "Progressive hints for the current exercise.",
      minWidth: 260, minHeight: 180, defaultWidth: 360, defaultHeight: 280,
      properties: {
        hintLevel: { type: "integer", min: 0, max: 5 },
        revealOneAtATime: { type: "boolean" },
      },
      defaultProperties: { hintLevel: 0, revealOneAtATime: true },
      tags: ["hint", "clue"],
    },
    {
      type: "ProgressPanel", title: "Learning progress", category: "progress",
      description: "Current session progress and completed learning objectives.",
      minWidth: 260, minHeight: 180, defaultWidth: 360, defaultHeight: 260,
      properties: {
        period: { type: "string", enum: ["session", "week", "course"] },
        showStreak: { type: "boolean" },
      },
      defaultProperties: { period: "session", showStreak: true },
      tags: ["progress", "activity"],
    },
    {
      type: "NotesPanel", title: "Notes", category: "learning",
      description: "Student notes associated with the current study thread.",
      minWidth: 280, minHeight: 180, defaultWidth: 400, defaultHeight: 300,
      properties: {
        autosave: { type: "boolean" },
        textSize: { type: "integer", min: 12, max: 28 },
      },
      defaultProperties: { autosave: true, textSize: 16 },
      tags: ["notes", "writing"],
    },
  ],
});

export const createStudyhelpComponent = (type, overrides) => studyhelpComponents.create(type, overrides);
