import express from "express";

import verifyToken from "../Middleware/AuthMiddleware.js";

import {
    createMedicalRecord,
    getMyMedicalRecords,
    updateMedicalRecord,
    deleteMedicalRecord,
} from "../Controllers/MedicalController.js";

const router = express.Router();

router.post("/", verifyToken, createMedicalRecord);
router.get("/", verifyToken, getMyMedicalRecords);
router.put("/:id", verifyToken, updateMedicalRecord);
router.delete("/:id", verifyToken, deleteMedicalRecord);

export default router;