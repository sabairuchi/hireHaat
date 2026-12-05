import jwt from "jsonwebtoken";
import User from "../models/user.js";

// @desc    Verify user authentication
// @access  Protected Routes

export const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Check Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    // 2. Check whether token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No token provided.",
      });
    }

    // 3. Verify JWT token
    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );

    // 4. Find authenticated user
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists.",
      });
    }

    // 5. Check account status
    if (user.accountStatus !== "active") {
      return res.status(403).json({
        success: false,
        message: "Account is not active.",
      });
    }

    // 6. Attach user to request
    req.user = user;

    // 7. Continue to next middleware or controller
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};
