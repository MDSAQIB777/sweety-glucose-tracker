const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) return res.status(401).json({ error: "Login required" });
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
};