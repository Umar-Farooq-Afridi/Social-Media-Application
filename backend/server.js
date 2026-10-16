import "dotenv/config";

import app from "./app.js";
import connectDB from "./configs/database.js";

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    console.log("\n=============================================");
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log("=============================================\n");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
