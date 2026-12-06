import model from "./model";
import { v4 as uuidv4 } from "uuid";

export default function QuizAttemptsDao() {
  function findAttemptsForUser(quizId, userId) {
    return model
      .find({ quiz: quizId, user: userId })
      .sort({ attemptNumber: -1 });
  }

  function findLatestAttempt(quizId, userId) {
    return model
      .findOne({
        quiz: quizId,
        user: userId,
        submittedAt: { $ne: null },
      })
      .sort({ attemptNumber: -1 });
  }

  function findActiveAttempt(quizId, userId) {
    return model.findOne({
      quiz: quizId,
      user: userId,
      submittedAt: null,
    });
  }

  function countAttempts(quizId, userId) {
    return model.countDocuments({
      quiz: quizId,
      user: userId,
    });
  }

  function createAttempt(attempt) {
    const newAttempt = { ...attempt, _id: uuidv4() };
    return model.create(newAttempt);
  }

  function submitAttempt(attemptId, userId, updates) {
    return model.findOneAndUpdate(
      {
        _id: attemptId,
        user: userId,
        submittedAt: null,
      },
      { $set: updates },
      { new: true }
    );
  }

  function deleteAttemptsForQuiz(quizId) {
    return model.deleteMany({ quiz: quizId });
  }

  return {
    findAttemptsForUser,
    findLatestAttempt,
    findActiveAttempt,
    countAttempts,
    createAttempt,
    submitAttempt,
    deleteAttemptsForQuiz,
  };
}