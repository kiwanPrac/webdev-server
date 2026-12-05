import type { Express } from "express";
import model from "./model";

export default function TodoRoutes(app: Express) {
  app.get("/lab6/todos", async (req, res) => {
    const filter: { completed?: boolean } = {};

    if (req.query.completed !== undefined) {
      filter.completed = req.query.completed === "true";
    }

    const todos = await model.find(filter);
    res.json(todos);
  });

  app.get("/lab6/todos/:id", async (req, res) => {
    const todo = await model.findById(req.params.id);
    res.json(todo);
  });

  app.post("/lab6/todos", async (req, res) => {
    const todo = await model.create(req.body);
    res.json(todo);
  });

  app.put("/lab6/todos/:id", async (req, res) => {
    const todo = await model.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    res.json(todo);
  });

  app.delete("/lab6/todos/:id", async (req, res) => {
    await model.findByIdAndDelete(req.params.id);
    res.sendStatus(200);
  });
}