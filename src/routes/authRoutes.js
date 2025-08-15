const express = require("express");
const authenticateToken = require("../middlewares/authenticate.js");
const authController = require("../controllers/authController.js");

const router = express.Router();

router.get("/login", authController.login);
router.get("/callback",authController.callback);

module.exports = router;
