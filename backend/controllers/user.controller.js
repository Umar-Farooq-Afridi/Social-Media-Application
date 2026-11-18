import User from "../models/user.model.js";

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
    const { username, bio, location, full_name } = request.body;

    const tempUser = await User.findById(userId);

    // use tempUser.username if username name is not given in the request body
    !username && (username = tempUser.username);

    // adding new username
    if (tempUser.username !== username) {
      const user = User.findOne({ username });
      if (user) {
        // we will change username if it is already ktaken
        username = tempUser.username;
      }
    }

    const updatedData = { username, bio, location, full_name };
  } catch (error) {
    console.log(error);
    response.status(500).json({ success: false, message: error.message });
  }
};
