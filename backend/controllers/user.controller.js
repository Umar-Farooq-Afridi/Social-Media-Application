import imagekit from "../configs/imageKit.js";
import User from "../models/user.model.js";
import fs from "fs";

// get user data through user id
export const getUserData = async (request, response) => {
  try {
    const { userId } = request.auth();
    const user = await User.findById(userId);
    if (!user) {
      return response
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    response.status(200).json({ success: true, user });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// update user data
export const updateUserData = async (request, response) => {
  try {
    const { userId } = request.auth();
    let { username, bio, location, full_name } = request.body;

    const tempUser = await User.findById(userId);

    // use tempUser.username if username name is not given in the request body
    !username && (username = tempUser.username);

    // adding new username
    if (tempUser.username !== username) {
      const user = await User.findOne({ username });
      if (user) {
        // we will change username if it is already ktaken
        username = tempUser.username;
      }
    }

    const updatedData = { username, bio, location, full_name };

    const profile = request.files.profile && request.files.profile[0];
    const cover = request.files.cover && request.files.cover[0];

    // optimized profile image with imagekit
    if (profile) {
      const buffer = fs.readFileSync(profile.path);
      const res = await imagekit.upload({
        file: buffer,
        fileName: profile.orginalname,
      });

      const url = imagekit.url({
        path: res.filePath,
        transformation: [
          { quality: "auto" },
          { format: "webp" },
          { width: "512" },
        ],
      });

      updatedData.profile_picture = url;
    }

    // optimized cover image with imagekit
    if (cover) {
      const buffer = fs.readFileSync(cover.path);
      const res = await imagekit.upload({
        file: buffer,
        fileName: profile.orginalname,
      });

      const url = imagekit.url({
        path: res.filePath,
        transformation: [
          { quality: "auto" },
          { format: "webp" },
          { width: "1280" },
        ],
      });

      updatedData.cover_photo = url;
    }

    const user = await User.findByIdAndUpdate(userId, updatedData, {
      new: true,
    });

    response.json({
      success: true,
      user,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// Discover User: find users using username, email, location or name
export const discoverUsers = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { input } = request.body;

    const allUsers = await User.find({
      $or: [
        { username: new RegExp(input, "i") },
        { eamil: new RegExp(input, "i") },
        { full_name: new RegExp(input, "i") },
        { location: new RegExp(input, "i") },
      ],
    });

    // remove the login user
    const filteredUsers = allUsers.filter((user) => user._id !== userId);

    response.status(200).json({ success: true, user: filteredUsers });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// Follow User controller function
export const followUser = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { id } = request.body;

    const user = await User.findById(userId);

    if (user.following.includes(id)) {
      return response.status(400).json({
        success: false,
        message: "You are already following this user.",
      });
    }

    // adding user(id) to your(userId) following list
    user.following.push(id);
    await user.save();

    // adding you(userId) to that user(id) followers list
    const toUser = await User.findById(id);
    toUser.followers.push(userId);
    await toUser.save();

    response
      .status(200)
      .json({ success: true, message: "You are following this User" });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// UnFollow User controller function
export const unfollowUser = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { id } = request.body;

    const user = await User.findById(userId);

    // removing user(id) from your(userId) following list
    user.following = user.following.filter((user) => user !== id);
    await user.save();

    // removing you(userId) from that user(id) followers list
    const toUser = await User.findById(id);
    toUser.followers = toUser.followers.filter((user) => user !== userId);
    await toUser.save();

    response.status(200).json({
      success: true,
      message: "You are no longer following this User",
    });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};
