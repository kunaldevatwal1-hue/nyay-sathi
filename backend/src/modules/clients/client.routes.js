import express from "express";
import {
    getClients,
    postClients,
    getClientsbyId,
    updateClient
} from "./client.controller.js";

const router = express.Router();

router.get("/", getClients);
router.get("/:id",getClientsbyId);
router.post("/", postClients);
router.patch("/:id",updateClient);

export default router;