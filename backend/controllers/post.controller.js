import fs from "fs";
import imagekit from "../configs/imageKit.js";
import Post from "../models/post.model.js";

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
