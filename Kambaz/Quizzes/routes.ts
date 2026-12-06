import QuizzesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import { v4 as uuidv4 } from "uuid";

export default function QuizRoutes(app) {
  const dao = QuizzesDao();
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

  const studentQuiz = (quiz) => {
    const data = quiz.toObject();

    delete data.accessCode;

    data.questions = data.questions.map((question) => {
      const { correctAnswers, ...rest } = question;
      return rest;
    });

    return data;
  };

  const findQuizzesForCourse = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { cid } = req.params;

    if (!currentUser) return res.sendStatus(401);

    if (!(await canAccessCourse(currentUser, cid))) {
      return res.sendStatus(403);
    }

    const quizzes = await dao.findQuizzesForCourse(cid);

    if (currentUser.role === "FACULTY") {
      return res.json(quizzes);
    }

    res.json(
      quizzes
        .filter((quiz) => quiz.published)
        .map(studentQuiz)
    );
  };

  const findQuizById = async (req, res) => {
    const currentUser = req.session["currentUser"];

    if (!currentUser) return res.sendStatus(401);

    const quiz = await dao.findQuizById(req.params.qid);

    if (!quiz) return res.sendStatus(404);

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    if (currentUser.role === "FACULTY") {
      return res.json(quiz);
    }

    if (!quiz.published) return res.sendStatus(404);

    const data = studentQuiz(quiz);
    delete data.questions;

    res.json(data);
  };

  const createQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { cid } = req.params;

    if (!currentUser) return res.sendStatus(401);

    if (
      currentUser.role !== "FACULTY" ||
      !(await canAccessCourse(currentUser, cid))
    ) {
      return res.sendStatus(403);
    }

    const quiz = await dao.createQuiz({
      course: cid,
      title: "New Quiz",
      published: false,
      questions: [],
    });

    res.json(quiz);
  };

  const updateQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { qid } = req.params;

    if (!currentUser) return res.sendStatus(401);
    if (currentUser.role !== "FACULTY") {
      return res.sendStatus(403);
    }

    const quiz = await dao.findQuizById(qid);

    if (!quiz) return res.sendStatus(404);

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    const { _id, course, ...updates } = req.body;

    if (updates.questions) {
      updates.questions = updates.questions.map((question) => ({
        ...question,
        _id: question._id || uuidv4(),
      }));
    }

    await dao.updateQuiz(qid, updates);

    const updatedQuiz = await dao.findQuizById(qid);

    res.json(updatedQuiz);
  };

  const deleteQuiz = async (req, res) => {
    const currentUser = req.session["currentUser"];
    const { qid } = req.params;

    if (!currentUser) return res.sendStatus(401);
    if (currentUser.role !== "FACULTY") {
      return res.sendStatus(403);
    }

    const quiz = await dao.findQuizById(qid);

    if (!quiz) return res.sendStatus(404);

    if (!(await canAccessCourse(currentUser, quiz.course))) {
      return res.sendStatus(403);
    }

    await dao.deleteQuiz(qid);

    res.sendStatus(200);
  };

  app.get("/api/courses/:cid/quizzes", findQuizzesForCourse);
  app.post("/api/courses/:cid/quizzes", createQuiz);
  app.get("/api/quizzes/:qid", findQuizById);
  app.put("/api/quizzes/:qid", updateQuiz);
  app.delete("/api/quizzes/:qid", deleteQuiz);
}