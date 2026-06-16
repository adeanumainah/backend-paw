import express from "express";
import verifyToken from "../Middleware/AuthMiddleware.js";
import isAdmin from "../Middleware/RoleMiddleware.js";
import {
  getDashboard,
  getAllUsers,
  getAllPets,
  getAllVaccinations,
  getAllMedicalRecords,
  getAllSchedules,
  deleteUser,
  deletePetByAdmin,
  deleteVaccinationByAdmin,
  deleteMedicalRecordByAdmin,
  deleteScheduleByAdmin,
} from "../Controllers/AdminController.js";

const router = express.Router();

// Dashboard
router.get("/dashboard", verifyToken, isAdmin, getDashboard);

// Users
router.get("/users", verifyToken, isAdmin, getAllUsers);
router.delete("/users/:id", verifyToken, isAdmin, deleteUser);

// Pets
router.get("/pets", verifyToken, isAdmin, getAllPets);
router.delete("/pets/:id", verifyToken, isAdmin, deletePetByAdmin);

// Vaccinations
router.get("/vaccinations", verifyToken, isAdmin, getAllVaccinations);
router.delete("/vaccinations/:id", verifyToken, isAdmin, deleteVaccinationByAdmin);

// Medical Records
router.get("/medical-records", verifyToken, isAdmin, getAllMedicalRecords);
router.delete("/medical-records/:id", verifyToken, isAdmin, deleteMedicalRecordByAdmin);

// Schedules
router.get("/schedules", verifyToken, isAdmin, getAllSchedules);
router.delete("/schedules/:id", verifyToken, isAdmin, deleteScheduleByAdmin);

export default router;
