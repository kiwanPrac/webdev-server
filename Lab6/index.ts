import mongoose from "mongoose";
import type { Express } from "express";

export default function Lab6(app: Express) {
  app.get("/lab6/status", (req, res) => {
    res.json({
      mongo: mongoose.connection.readyState === 1,
      note: process.env.DATABASE_CONNECTION_STRING
        ? "DATABASE_CONNECTION_STRING is set"
        : "DATABASE_CONNECTION_STRING is not set",
    });
  });
}