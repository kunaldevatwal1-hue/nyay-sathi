import express from "express";
import clientRoutes from "./modules/clients/client.routes.js";

const app = express();

app.use(express.json());

app.use("/api/clients", clientRoutes);


export default app;