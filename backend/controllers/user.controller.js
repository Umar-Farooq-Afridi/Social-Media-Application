import imagekit from "../configs/imageKit.js";
import Connection from "../models/connection.model.js";
import User from "../models/user.model.js";
import fs from "fs";
import Post from "../models/post.model.js";
import { inngest } from "../inngest/index.js";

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

// Send Connection request
export const sendConnectionRequest = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { id } = request.body;

    // check if user has send more then 20 connection requests in last 24 hours
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const connectionRequests = await Connection.find({
      from_user_id: userId,
      created_at: { $gt: last24Hours },
    });

    const allowedConnectionRequests = 20;
    if (connectionRequests.length >= allowedConnectionRequests) {
      return response.status(400).json({
        success: false,
        message:
          "You have send more then 20 connection requests in last 24 hours.",
      });
    }

    // check if users are already connected
    const connection = await Connection.findOne({
      $or: [
        { from_user_id: userId, to_user_id: id },
        { from_user_id: id, to_user_id: userId },
      ],
    });

    if (!connection) {
      const newConnection = await Connection.create(
        { from_user_id: userId },
        { to_user_id: id },
      );

      // schedule connection request reminder email after 24 hours when the connection is pending
      await inngest.send({
        name: "app/connection-request",
        data: { connectionId: newConnection._id },
      });

      return response.status(200).json({
        success: true,
        message: "Connection request send successfully.",
      });
    } else if (connection && connection.status === "accepted") {
      return response.status(400).json({
        success: false,
        message: "You are already connected with this user",
      });
    }

    return response.status(400).json({
      success: false,
      message: "Connection request pending.",
    });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// Get User Connections
export const getUserConnections = async (request, response) => {
  try {
    const { userId } = request.auth();
    const user = await User.findById(userId).populate(
      "connections followers following",
    );

    const connections = user.collections;
    const followers = user.followers;
    const following = user.following;

    const pendingConnections = await Connection.find({
      to_user_id: userId,
      status: "pending",
    })
      .populate("from_user_id")
      .map((connection) => connection.from_user_id);

    response.status(200).json({
      success: true,
      connections,
      followers,
      following,
      pendingConnections,
    });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// Accept User Connections
export const acceptUserConnections = async (request, response) => {
  try {
    const { userId } = request.auth();
    const { id } = request.body;

    const connection = await Connection.findOne({
      from_user_id: id,
      to_user_id: userId,
    });

    if (!connection) {
      response
        .status(404)
        .json({ success: false, message: "Connection not found." });
    }

    const user = await User.findById(userId);
    user.connections.push(id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.connections.push(userId);
    await toUser.save();

    connection.status = "accepted";
    await connection.save();
    response
      .status(200)
      .json({ success: true, message: "Connection accepted successfully." });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};

// get user profile
export const getUserProfiles = async (request, response) => {
  try {
    const { profileId } = request.body;
    const profile = await User.findById(profileId);

    if (!profile) {
      return response
        .status(404)
        .json({ success: false, message: "Profile not found." });
    }

    const posts = await Post.find({ user: profileId }).populate("user");

    response.status(200).json({ success: true, profile, posts });
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};
