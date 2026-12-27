import {Router} from "express";import {authenticate} from "../../middlewares/auth.middleware.js";import * as c from "./diary.controller.js";
const r=Router();r.use(authenticate);
r.get("/",c.get);r.get("/today",c.get);r.get("/upcoming",c.get);r.get("/historical",c.get);r.get("/range",c.get);
export default r;
