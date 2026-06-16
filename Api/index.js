import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import AdminRouter from "../Routes/AdminRoutes.js";
import AuthRouter from "../Routes/AuthRoutes.js";
import PetsRouter from "../Routes/PetsRoutes.js";
import VaccinesRouter from "../Routes/VaccinesRoutes.js";
import MedicalRouter from "../Routes/MedicalRoutes.js";
import ScheduleRouter from "../Routes/ScheduleRoutes.js";

import ArticleRouter from "../Routes/ArticleRoutes.js";
import HealthTipRouter from "../Routes/HealthTipRoutes.js";
import FoodRouter from "../Routes/FoodRecommendationRoutes.js";


dotenv.config();

const app = express();

app.use(
    cors({
        origin: ["http://localhost:5173"],
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
    })
);

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));


app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "PawCare API Running 🚀",
    });
});

app.use("/api/admin", AdminRouter);
app.use("/api/auth", AuthRouter);
app.use("/api/pets", PetsRouter);
app.use("/api/vaccines", VaccinesRouter);
app.use("/api/medical", MedicalRouter);
app.use("/api/schedules", ScheduleRouter);
app.use("/api/articles", ArticleRouter);
app.use("/api/health-tips", HealthTipRouter);
app.use("/api/foods", FoodRouter);





app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);

    res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
});

const PORT = process.env.SERVER_PORT || 3000;

if (process.env.NODE_ENV !== "production") {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

export default app;