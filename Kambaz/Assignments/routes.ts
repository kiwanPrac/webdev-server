import AssignmentsDao from "./dao";
import requireFaculty from "../middleware/requireFaculty";

export default function AssignmentRoutes(app) {
  const dao = AssignmentsDao();

  const findAssignmentsForCourse = async (req, res) => {
    const assignments = await dao.findAssignmentsForCourse(
      req.params.courseId
    );
    res.json(assignments);
  };

  const createAssignmentForCourse = async (req, res) => {
    const created = await dao.createAssignment({
      ...req.body,
      course: req.params.courseId,
    });
    res.json(created);
  };

  const updateAssignment = async (req, res) => {
    const status = await dao.updateAssignment(
      req.params.assignmentId,
      req.body
    );
    res.json(status);
  };

  const deleteAssignment = async (req, res) => {
    await dao.deleteAssignment(req.params.assignmentId);
    res.sendStatus(200);
  };

  app.get("/api/courses/:courseId/assignments", findAssignmentsForCourse);
  app.post("/api/courses/:courseId/assignments", requireFaculty, createAssignmentForCourse);
  app.put("/api/assignments/:assignmentId", requireFaculty, updateAssignment);
  app.delete("/api/assignments/:assignmentId", requireFaculty, deleteAssignment);
}