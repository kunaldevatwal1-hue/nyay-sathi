import {Router} from "express";
import {authenticate} from "../../middlewares/auth.middleware.js";
import * as c from "./order.controller.js";
const r=Router();r.use(authenticate);
r.post("/cases/:caseId/orders",c.create);r.get("/cases/:caseId/orders",c.list);r.get("/cases/:caseId/orders/:orderId",c.getOne);r.patch("/cases/:caseId/orders/:orderId",c.update);r.delete("/cases/:caseId/orders/:orderId",c.remove);
export default r;
