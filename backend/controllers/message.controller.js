import fs from "fs";
import imagekit from "../configs/imageKit.js";
import Message from "../models/message.model.js";

// Create an empty object to store SS Event connections
const connections = {};

// Controller function for the SSE endpoint
export const sseController = (request, response) => {
  const { userId } = request.params;
  console.log("New client connected: ", userId);

  // Set SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  // Add the client's response object to the connections object
  connections[userId] = response;

  // send an initial event to client
  response.write("Log: Connected to SSE stream\n\n");

  // handle client disconnection
  response.on("close", () => {
    // remove client's response object form the connections array
    delete connections[userId];
    console.log("CLient disconnected.");
  });
};

// send message controller function
export const sendMessage = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { to_user_id, text } = request.body;
    const image = request.file;

    let media_url = "";

    let message_type = image ? "image" : "text";
    if (message_type === "image") {
      const fileBuffer = fs.readFileSync(image.path);
      const res = await imagekit.upload({
        file: fileBuffer,
        fileName: image.originalname,
      });

      media_url = imagekit.url({
        path: res.filePath,
        transformation: [
          { quality: "auto" },
          { format: "webp" },
          { width: "1280" },
        ],
      });
    }

    const message = await Message.create({
      from_user_id: userId,
      to_user_id,
      text,
      message_type,
      media_url,
    });

    response.status(200).json({ success: true, message });

    // send message to to_user_id using SSE
    const messageWithUserData = await Message.findById(message._id).populate(
      "from_user_id",
    );
    if (connections[to_user_id]) {
      connections[to_user_id].write(
        `data: ${JSON.stringify(messageWithUserData)}\n\n`,
      );
    }
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// get chat messages controller function
export const getChatMessages = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { to_user_id } = request.body;

    const messages = await Message.find({
      // get both messages if userId is sender and to_user_id is reciever OR if to_user_id is sender and userId is reciever
      $or: [
        { from_user_id: userId, to_user_id },
        { from_user_id: to_user_id, to_user_id: userId },
      ],
    }).sort({ created_at: -1 });

    // mark messages as seen
    await Message.updateMany(
      {
        from_user_id: to_user_id,
        to_user_id: userId,
      },
      { seen: true },
    );

    response.status(200).json({ success: true, messages });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// get user recent messages controller function
export const getUserRecentMessages = async (request, response) => {
  try {
    const { userId } = request.auth();

    const messages = await Message.find(
      { to_user_id: userId }.populate("from_user_id to_user_id"),
    ).sort({ created_at: -1 });

    response.status(200).json({ success: true, messages });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};
