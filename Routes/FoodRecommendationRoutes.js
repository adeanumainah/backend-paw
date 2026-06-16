import express from "express";
import verifyToken from "../Middleware/AuthMiddleware.js";
import isAdmin from "../Middleware/RoleMiddleware.js";
import {
    getAllFoods,
    getActiveFoods,
    getFoodById,
    createFood,
    updateFood,
    deleteFood,
    toggleFoodStatus
} from "../Controllers/FoodRecommendationController.js";

const router = express.Router();

// Public routes (for user dashboard)
router.get("/public", getActiveFoods);

// Protected admin routes
router.get("/", verifyToken, isAdmin, getAllFoods);
router.get("/:id", verifyToken, isAdmin, getFoodById);
router.post("/", verifyToken, isAdmin, createFood);
router.put("/:id", verifyToken, isAdmin, updateFood);
router.delete("/:id", verifyToken, isAdmin, deleteFood);
router.patch("/:id/toggle", verifyToken, isAdmin, toggleFoodStatus);

export default router;