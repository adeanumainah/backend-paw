import express from "express";

import verifyToken from "../Middleware/AuthMiddleware.js";
import upload from "../Middleware/UploadMiddleware.js";

import {
  createPet,
  getMyPets,
  updatePet,
  deletePet,
} from "../Controllers/PetsController.js";

const router = express.Router();

router.post("/", verifyToken, upload.single("photo"), createPet);
router.get("/", verifyToken, getMyPets);
router.put("/:id", verifyToken, upload.single("photo"), updatePet);
router.delete("/:id", verifyToken, deletePet);

export default router;
