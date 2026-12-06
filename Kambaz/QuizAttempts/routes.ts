import QuizAttemptsDao from "./dao";
import QuizzesDao from "../Quizzes/dao";
import EnrollmentsDao from "../Enrollments/dao";

export default function QuizAttemptRoutes(app) {
  const dao = QuizAttemptsDao();
  const quizzesDao = QuizzesDao();
  const enrollmentsDao = EnrollmentsDao();

  const canAccessCourse = async (user, courseId) => {
    if (!user) return false;

    const courses = await enrollmentsDao.findCoursesForUser(user._id);

    return courses.some((course) => {
      if (!course) return false;

      const id =
        typeof course === "string"
          ? course
          : (course as { _id: string })._id;

      return String(id) === String(courseId);
    });
  };

  const isAvailable = (quiz) => {
    const now = Date.now();

    if (
      quiz.availableDate &&
      now < new Date(quiz.availableDate).getTime()
    ) {
      return false;
    }

    if (
      quiz.untilDate &&
      now > new Date(quiz.untilDate).getTime()
    ) {
      return false;
    }

    return true;
  };

  const shuffle = (choices) => {
    const result = [...choices];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  };

  const getStudentQuiz = (quiz) => {
    const data = quiz.toObject();

    delete data.accessCode;

    data.questions = data.questions.map((question) => {
      const { correctAnswers, ...rest } = question;

      const choices =
        question.type === "TRUE_FALSE"
          ? ["True", "False"]
          : question.choices;

      return {
        ...rest,
        choices: quiz.shuffleAnswers
          ? shuffle(choices)
          : choices,
      };
    });

    return data;
  };

  const gradeQuiz = (quiz, submittedAnswers) => {
    const answers = quiz.questions.map((question) => {
      const submitted = submittedAnswers.find(
        (answer) => answer.questionId === question._id
      );

      const answer = String(submitted?.answer ?? "");

      const normalize = (value) => {
        const text = String(value).trim();

        return question.type === "FILL_IN_THE_BLANK" ||
          question.type === "TRUE_FALSE"
          ? text.toLowerCase()
          : text;
      };

      const correct =
        answer.trim() !== "" &&
        question.correctAnswers.some(
          (value) => normalize(value) === normalize(answer)
        );

      return {
        questionId: question._id,
        answer,
        correct,
        points: correct ? question.points : 0,
      };
    });

    const score = answers.reduce(
      (total, answer) => total + answer.points,
      0
    );

    const totalPoints = quiz.questions.reduce(
      (total, question) => total + question.points,
      0
    );

    return { answers, score, totalPoints };
  };

  const startQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { qid } = req.params;

    if (!currentUser) return res.sendStatus(401);

    if (currentUser.role !== "STUDENT") {
      return res.sendStatus(403);
    }

    const quiz = await quizzesDao.findQuizById(qid);

    if (!quiz || !quiz.published) {
      return res.sendStatus(404);
    }

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    if (!isAvailable(quiz)) {
      return res.status(403).json({
        message: "Quiz is not available.",
      });
    }

    if (
      quiz.accessCode &&
      quiz.accessCode !== req.body?.accessCode
    ) {
      return res.status(403).json({
        message: "Invalid access code.",
      });
    }

    const activeAttempt = await dao.findActiveAttempt(
      qid,
      currentUser._id
    );

    if (activeAttempt) {
      return res.json({
        attemptId: activeAttempt._id,
        startedAt: activeAttempt.startedAt,
        attemptNumber: activeAttempt.attemptNumber,
        quiz: getStudentQuiz(quiz),
      });
    }

    const count = await dao.countAttempts(
      qid,
      currentUser._id
    );

    const maxAttempts = quiz.multipleAttempts
      ? quiz.howManyAttempts
      : 1;

    if (count >= maxAttempts) {
      return res.status(403).json({
        message: "No attempts remaining.",
      });
    }

    try {
      const attempt = await dao.createAttempt({
        quiz: qid,
        user: currentUser._id,
        attemptNumber: count + 1,
        startedAt: new Date(),
      });

      res.json({
        attemptId: attempt._id,
        startedAt: attempt.startedAt,
        attemptNumber: attempt.attemptNumber,
        quiz: getStudentQuiz(quiz),
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: "Attempt already exists.",
        });
      }

      throw error;
    }
  };

  const submitQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { qid } = req.params;

    if (!currentUser) return res.sendStatus(401);

    if (currentUser.role !== "STUDENT") {
      return res.sendStatus(403);
    }

    const quiz = await quizzesDao.findQuizById(qid);

    if (!quiz) return res.sendStatus(404);

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    const attempt = await dao.findActiveAttempt(
      qid,
      currentUser._id
    );

    if (!attempt || attempt._id !== req.body?.attemptId) {
      return res.status(403).json({
        message: "No matching active attempt.",
      });
    }

    const answers = req.body?.answers;

    if (
      !Array.isArray(answers) ||
      !answers.every(
        (answer) =>
          answer &&
          typeof answer.questionId === "string" &&
          typeof answer.answer === "string"
      )
    ) {
      return res.sendStatus(400);
    }

    const elapsed =
      Date.now() - new Date(attempt.startedAt).getTime();

    const timeLimit = quiz.timeLimit * 60 * 1000;

    const expired =
      elapsed > timeLimit ||
      (quiz.untilDate &&
        Date.now() > new Date(quiz.untilDate).getTime());

    const result = gradeQuiz(
      quiz,
      expired ? [] : answers
    );

    const submitted = await dao.submitAttempt(
      attempt._id,
      currentUser._id,
      {
        ...result,
        submittedAt: new Date(),
      }
    );

    if (!submitted) {
      return res.status(409).json({
        message: "Quiz already submitted.",
      });
    }

    res.json(submitted);
  };

  const findLatestAttempt = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { qid } = req.params;

    if (!currentUser) return res.sendStatus(401);

    if (currentUser.role !== "STUDENT") {
      return res.sendStatus(403);
    }

    const quiz = await quizzesDao.findQuizById(qid);

    if (!quiz) return res.sendStatus(404);

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    const attempt = await dao.findLatestAttempt(
      qid,
      currentUser._id
    );

    const attemptsUsed = await dao.countAttempts(
      qid,
      currentUser._id
    );

    const maxAttempts = quiz.multipleAttempts
      ? quiz.howManyAttempts
      : 1;

    res.json({
      attempt,
      attemptsUsed,
      maxAttempts,
      attemptsRemaining: Math.max(
        0,
        maxAttempts - attemptsUsed
      ),
    });
  };

  const previewQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { qid } = req.params;

    if (!currentUser) return res.sendStatus(401);

    if (currentUser.role !== "FACULTY") {
      return res.sendStatus(403);
    }

    const quiz = await quizzesDao.findQuizById(qid);

    if (!quiz) return res.sendStatus(404);

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    const answers = req.body?.answers;

    if (
      !Array.isArray(answers) ||
      !answers.every(
        (answer) =>
          answer &&
          typeof answer.questionId === "string" &&
          typeof answer.answer === "string"
      )
    ) {
      return res.sendStatus(400);
    }

    const result = gradeQuiz(quiz, answers);

    res.json(result);
  };

  app.post("/api/quizzes/:qid/start", startQuiz);
  app.post("/api/quizzes/:qid/attempts", submitQuiz);
  app.get("/api/quizzes/:qid/attempts/latest", findLatestAttempt);
  app.post("/api/quizzes/:qid/preview", previewQuiz);
}