import "dotenv/config";

import app from "./src/app.js";
import { initializeDatabase } from "./src/config/initialize-database.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`GreenBasket server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start GreenBasket server:", error);
    process.exit(1);
  }
}

startServer();
