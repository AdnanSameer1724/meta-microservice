const express = require("express");
const authenticateToken = require("../middlewares/authenticate.js");
const authController = require("../controllers/authcontroller");

const router = express.Router();
router.get("/login",authenticateToken, authController.login);
router.get("/callback",authenticateToken,authController.callback);

module.exports = router;
