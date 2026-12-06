import mongoose from "mongoose";

// 
const questionSchema = new mongoose.Schema({
  _id: String,
  title: { type: String, default: "Question" },
  type: {
    type: String,
    enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_IN_THE_BLANK"],
    default: "MULTIPLE_CHOICE",
  },
  points: { type: Number, default: 1, min: 0 },
  question: { type: String, default: "" },
  choices: { type: [String], default: [] },
  correctAnswers: { type: [String], default: [] },
});

const schema = new mongoose.Schema(
  {
    _id: String,
    course: { type: String, ref: "CourseModel", required: true },
    title: { type: String, default: "New Quiz" },
    description: { type: String, default: "" },
    quizType: {
      type: String,
      enum: [
        "Graded Quiz",
        "Practice Quiz",
        "Graded Survey",
        "Ungraded Survey",
      ],
      default: "Graded Quiz",
    },
    assignmentGroup: {
      type: String,
      enum: ["Quizzes", "Exams", "Assignments", "Project"],
      default: "Quizzes",
    },
    published: { type: Boolean, default: false },
    shuffleAnswers: { type: Boolean, default: true },
    timeLimit: { type: Number, default: 20, min: 1 },
    multipleAttempts: { type: Boolean, default: false },
    howManyAttempts: { type: Number, default: 1, min: 1 },
    showCorrectAnswers: { type: Boolean, default: false },
    showCorrectAnswersAt: Date,
    hideCorrectAnswersAt: Date,
    accessCode: { type: String, default: "" },
    oneQuestionAtATime: { type: Boolean, default: true },
    webcamRequired: { type: Boolean, default: false },
    lockQuestionsAfterAnswering: { type: Boolean, default: false },
    dueDate: Date,
    availableDate: Date,
    untilDate: Date,
    questions: { type: [questionSchema], default: [] },
  },
  { collection: "quizzes" }
);

export default schema;