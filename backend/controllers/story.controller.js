import fs from "fs";
import imagekit from "../configs/imageKit.js";
import Story from "../models/story.model.js";
import User from "../models/user.model.js";
import { inngest } from "../inngest/index.js";

// create/add user story
export const addUserStory = async (request, response) => {
  try {
    const { userId } = request.auth();

    const { content, media_type, background_color } = request.body;
    const media = request.file;

    let media_url = "";
    // upload media to imagekit
    if (media_type === "image" || media_type === "video") {
      const fileBuffer = fs.readFileSync(media.path);
      const res = await imagekit.upload({
        file: fileBuffer,
        fileName: media.originalname,
      });

      media_url = res.url;
    }

    // create story
    const story = await Story.create({
      user: userId,
      content,
      media_url,
      media_type,
      background_color,
    });

    // schedule story deleteion after 24 hours
    await inngest.send({
      name: "app/story.delete",
      data: { storyId: story._id },
    });

    response
      .status(200)
      .json({ success: true, message: "Story created successfully." });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// get user stories
export const getStories = async (request, response) => {
  try {
    const { userId } = request.auth();
    const user = await User.findById(userId);

    // User connections and followings
    const userIds = [userId, ...user.connections, ...user.following];

    const stories = await Story.find({ user: { $in: userIds } })
      .populate("user")
      .sort({ createdAt: -1 });

    response.json({ success: true, stories });
  } catch (error) {
    console.log(error);
    response.json({ success: false, message: error.message });
  }
};
