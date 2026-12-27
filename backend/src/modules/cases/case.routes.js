import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import * as controller from "./case.controller.js";

const router = Router();
router.use(authenticate);
router.post("/", controller.create);
router.get("/", controller.list);
router.get("/:id", controller.getOne);
router.patch("/:id", controller.update);
router.delete("/:id", controller.remove);
router.post("/:id/clients/:clientId", controller.addClient);
router.get("/:id/clients", controller.listClients);
router.post("/:id/parties", controller.addParty);
router.get("/:id/parties", controller.listParties);

export default router;
