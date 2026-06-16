import express from "express";

import verifyToken from "../Middleware/AuthMiddleware.js";

import {
    createVaccine,
    getMyVaccines,
    updateVaccine,
    deleteVaccine,
} from "../Controllers/VaccinesController.js";

const router = express.Router();

router.post("/", verifyToken, createVaccine);
router.get("/", verifyToken, getMyVaccines);
router.put("/:id", verifyToken, updateVaccine);
router.delete("/:id", verifyToken, deleteVaccine);

export default router;