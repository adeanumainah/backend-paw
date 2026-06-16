import express from "express";
import verifyToken from "../Middleware/AuthMiddleware.js";
import isAdmin from "../Middleware/RoleMiddleware.js";
import {
    getAllTips,
    getActiveTips,
    getTipById,
    createTip,
    updateTip,
    deleteTip,
    toggleTipStatus
} from "../Controllers/HealthTipController.js";

const router = express.Router();

// Public routes (for user dashboard)
router.get("/public", getActiveTips);

// Protected admin routes
router.get("/", verifyToken, isAdmin, getAllTips);
router.get("/:id", verifyToken, isAdmin, getTipById);
router.post("/", verifyToken, isAdmin, createTip);
router.put("/:id", verifyToken, isAdmin, updateTip);
router.delete("/:id", verifyToken, isAdmin, deleteTip);
router.patch("/:id/toggle", verifyToken, isAdmin, toggleTipStatus);

export default router;