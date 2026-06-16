import express from "express";
import {
    register,
    login,
    profile,
    logout,
    updateProfile,
} from "../Controllers/AuthController.js";
import verifyToken from "../Middleware/AuthMiddleware.js";
import { uploadProfilePicture } from "../Middleware/UploadMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/profile", verifyToken, profile);
router.put("/profile", verifyToken, uploadProfilePicture, updateProfile);
router.post("/logout", logout);

export default router;
