export default function requireFaculty(req, res, next) {
    const currentUser = req.session["currentUser"];
  
    if (!currentUser) {
      return res.sendStatus(401);
    }
  
    if (currentUser.role !== "FACULTY") {
      return res.sendStatus(403);
    }
  
    next();
  }