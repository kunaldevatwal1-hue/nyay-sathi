import express from "express";
import cors from "cors";
import helmet from "helmet";
import pool from "./config/db.js";
import authRoutes from "./modules/auth/auth.routes.js";
import clientRoutes from "./modules/clients/client.routes.js";
import caseRoutes from "./modules/cases/case.routes.js";
import hearingRoutes from "./modules/hearings/hearing.routes.js";
import orderRoutes from "./modules/orders/order.routes.js";
import feeRoutes from "./modules/fees/fee.routes.js";
import diaryRoutes from "./modules/diary/diary.routes.js";
import ecourtsRoutes from "./modules/ecourts/ecourts.routes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => res.status(200).json({ status: "ok" }));

app.get("/api/db-test", async (req, res, next) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.status(200).json(result.rows[0]);
    } catch (error) {
        next(error);
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api", hearingRoutes);
app.use("/api", orderRoutes);
app.use("/api", feeRoutes);
app.use("/api/diary", diaryRoutes);
app.use("/api/ecourts", ecourtsRoutes);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON request body" });
    }
    if (error.code === "23505") {
        return res.status(409).json({ error: "Duplicate record" });
    }
    if (error.code === "23514") {
        return res.status(400).json({ error: "Invalid database constraint" });
    }
    if (error.code === "23502") {
        return res.status(400).json({ error: "Required database field is missing" });
    }
    if (error.code === "23503") {
        return res.status(409).json({ error: "Related record not found" });
    }
    console.error(error);
    return res.status(error.statusCode || 500).json({
        error: error.statusCode ? error.message : "Internal server error"
    });
});

export default app;
