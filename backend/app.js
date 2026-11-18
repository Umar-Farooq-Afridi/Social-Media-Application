import express from "express";
import cors from "cors";
import { inngest, functions } from "./inngest/index.js";
import { serve } from "inngest/express";
import { clerkMiddleware } from "@clerk/express";

const app = express();

app.use(cors());
app.use(express.json());

app.use(clerkMiddleware());

app.use("/api/inngest", serve({ client: inngest, functions }));

app.get("/", (request, response) => {
  response.send("<h1>PingUp - Social Media Application by Umar Farooq.</h1>");
});

export default app;
