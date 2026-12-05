//@desc  Restrict access to certain routes based on user roles
//@access  Protected routes

export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to access this route.",
            });
        }
        next();
    };
};
