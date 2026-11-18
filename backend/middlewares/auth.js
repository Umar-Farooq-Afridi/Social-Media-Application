export const protect = async (request, response, next) => {
  try {
    const { userId } = await request.auth();
    if (!userId) {
      return response
        .status(404)
        .json({ success: false, message: "User not authenticated" });
    }

    next();
  } catch (error) {
    response.status(500).json({ success: false, message: error.message });
  }
};
