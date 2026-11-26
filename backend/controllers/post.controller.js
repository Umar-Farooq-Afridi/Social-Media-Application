import fs from "fs";
import imagekit from "../configs/imageKit.js";
import Post from "../models/post.model.js";
import User from "../models/user.model.js";

// create/add post
export const addPost = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { content, post_type } = request.body;

    const images = request.files;

    let image_urls = [];
    if (images.length) {
      image_urls = await Promise.all(
        images.map(async (image) => {
          const fileBuffer = fs.readFileSync(image.path);
          const res = await imagekit.upload({
            file: fileBuffer,
            fileName: profile.orginalname,
            folder: "posts",
          });

          const url = imagekit.url({
            path: res.filePath,
            transformation: [
              { quality: "auto" },
              { format: "webp" },
              { width: "1280" },
            ],
          });

          return url;
        }),
      );
    }

    await Post.create({
      user: userId,
      content,
      image_urls,
      post_type,
    });

    response
      .status(200)
      .json({ success: true, message: "Post created Successfully." });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// get posts for feed
export const getFeedPosts = async (request, response) => {
  try {
    const { userId } = request.auth();
    const user = await User.findById(userId);

    // user connections and followings
    const userIds = [userId, ...user.connections, ...user.following];

    const posts = await Post.find({ user: { $in: userIds } })
      .populate("user")
      .sort({ created: -1 });

    response.status(200).json({ success: true, posts });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// like post
export const likePost = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { postId } = request.body;

    const post = await Post.findById(postId);

    if (post.likes_count.includes(userId)) {
      // unlike post (that is already liked)
      post.likes_count = post.likes_count.filter((user) => user !== userId);
      await post.save();
      response.status(200).json({ success: true, message: "Post unliked." });
    } else {
      // like post (that is not liked or already unloked)
      post.likes_count.push(userId);
      await post.save();
      response.status(200).json({ success: true, message: "Post liked." });
    }
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};
