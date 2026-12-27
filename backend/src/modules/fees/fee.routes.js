import {Router} from "express";import {authenticate} from "../../middlewares/auth.middleware.js";import * as c from "./fee.controller.js";
const r=Router();r.use(authenticate);
r.post("/cases/:caseId/fees",c.setFee);r.post("/cases/:caseId/payments",c.addPayment);r.get("/cases/:caseId/payments",c.payments);r.get("/cases/:caseId/fees/summary",c.summary);r.get("/clients/:clientId/fees/summary",c.clientSummary);
export default r;
