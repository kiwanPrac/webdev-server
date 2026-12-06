import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    questionId: String,
    answer: { type: String, default: "" },
    correct: Boolean,
    points: { type: Number, default: 0 },
  },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    _id: String,
    quiz: { type: String, ref: "QuizModel", required: true },
    user: { type: String, ref: "UserModel", required: true },
    answers: { type: [answerSchema], default: [] },
    score: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    attemptNumber: { type: Number, required: true, min: 1 },
    startedAt: { type: Date, default: Date.now },
    submittedAt: Date,
  },
  { collection: "quizAttempts" }
);

schema.index(
  { quiz: 1, user: 1, attemptNumber: 1 },
  { unique: true }
);

export default schema;