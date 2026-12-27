import jwt from "jsonwebtoken";

export function authenticate(req, res, next) {
    const header = req.get("authorization");
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Authentication required" });
    }

    try {
        const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
        req.lawyer = { id: payload.sub };
        return next();
    } catch (error) {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}