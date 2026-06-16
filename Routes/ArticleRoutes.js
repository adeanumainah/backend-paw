import express from "express";
import verifyToken from "../Middleware/AuthMiddleware.js";
import isAdmin from "../Middleware/RoleMiddleware.js";
import {
    getAllArticles,
    getPublishedArticles,
    getArticleById,
    createArticle,
    updateArticle,
    deleteArticle,
    getCategories
} from "../Controllers/ArticleController.js";

const router = express.Router();

// Public routes (for user)
router.get("/public", getPublishedArticles);
router.get("/categories", getCategories);

// Protected admin routes
router.get("/", verifyToken, isAdmin, getAllArticles);
router.get("/:id", verifyToken, isAdmin, getArticleById);
router.post("/", verifyToken, isAdmin, createArticle);
router.put("/:id", verifyToken, isAdmin, updateArticle);
router.delete("/:id", verifyToken, isAdmin, deleteArticle);

export default router;