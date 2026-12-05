import EnrollmentsDao from "./dao";

export default function EnrollmentRoutes(app) {
  const dao = EnrollmentsDao();

  const enrollIntoCourse = async (req, res) => {
    const { uid, cid } = req.params;
    await dao.enrollUserInCourse(uid, cid);
    res.sendStatus(200);
  };

  const unenrollFromCourse = async (req, res) => {
    const { uid, cid } = req.params;
    await dao.unenrollUserFromCourse(uid, cid);
    res.sendStatus(200);
  };

  app.post("/api/users/:uid/courses/:cid", enrollIntoCourse);
  app.delete("/api/users/:uid/courses/:cid", unenrollFromCourse);
}