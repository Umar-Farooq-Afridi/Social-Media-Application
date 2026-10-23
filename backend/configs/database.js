import mongoose from "mongoose";

async function connectDB() {
  try {
    // show successfull message when connection establish
    mongoose.connection.on("connected", () => {
      console.log("Database Connected Successfully");
    });

    await mongoose.connect(`${process.env.MONGODB_URL}`);
  } catch (error) {
    console.error("Database Connection Failed:", error.message);
    process.exit(1);
  }
}

export default connectDB;
