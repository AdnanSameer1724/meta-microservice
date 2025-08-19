
const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next) => {
  let token = req.cookies?.authToken;
  console.log('Microservie Authetication Token',token);
  if (!token) return res.sendStatus(401);
  jwt.verify(token, process.env.SECRET_KEY, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

module.exports = authenticateToken;
