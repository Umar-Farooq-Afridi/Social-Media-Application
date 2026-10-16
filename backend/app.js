import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (request, response) => {
  response.send("<h1>PingUp - Social Media Application by Umar Farooq.</h1>");
});

export default app;
