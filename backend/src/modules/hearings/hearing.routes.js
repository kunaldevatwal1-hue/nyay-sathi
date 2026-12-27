import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import * as controller from "./hearing.controller.js";

const router=Router();
router.use(authenticate);
router.post("/cases/:caseId/hearings",controller.create);
router.patch("/cases/:caseId/hearings/:hearingId",controller.update);
router.get("/cases/:caseId/hearings",controller.history);
router.get("/hearings/upcoming",controller.upcoming);
export default router;
