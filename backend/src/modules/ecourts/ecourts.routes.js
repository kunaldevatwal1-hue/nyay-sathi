import {Router} from "express";import {authenticate} from "../../middlewares/auth.middleware.js";import * as controller from "./ecourts.controller.js";
const r=Router();r.use(authenticate);
r.get("/preview/:cnr",controller.preview);
r.post("/import",controller.importCase);
r.post("/cases/:id/sync",controller.sync);
r.get("/cases/:id/sync-history",controller.syncHistory);
export default r;
