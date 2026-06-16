import express from "express";

import verifyToken from "../Middleware/AuthMiddleware.js";

import {
  createSchedule,
  getMySchedules,
  updateSchedule,
  deleteSchedule,
  getUpcomingSchedules,
} from "../Controllers/ScheduleController.js";

const router = express.Router();

router.post("/", verifyToken, createSchedule);
router.get("/", verifyToken, getMySchedules);
router.put("/:id", verifyToken, updateSchedule);
router.delete("/:id", verifyToken, deleteSchedule);

router.get("/upcoming", verifyToken, getUpcomingSchedules);

export default router;
