import {Router} from "express";import {authenticate} from "../../middlewares/auth.middleware.js";import * as provider from "./ecourts.provider.js";import * as repo from "./ecourts.repository.js";
const r=Router();r.use(authenticate);
function cnr(value){return /^[A-Za-z0-9]{16}$/.test(value||"");}
r.get("/preview/:cnr",async(req,res,next)=>{if(!cnr(req.params.cnr))return res.status(400).json({error:"CNR must be 16 alphanumeric characters"});try{res.status(200).json(await provider.fetchCaseByCnr(req.params.cnr));}catch(e){next(e);}});
r.post("/import",async(req,res,next)=>{if(!cnr(req.body?.cnr))return res.status(400).json({error:"CNR must be 16 alphanumeric characters"});try{const data=await provider.fetchCaseByCnr(req.body.cnr);const row=await repo.importCase(req.lawyer.id,data);res.status(200).json({mock:provider.isMockConfigured(),case:row});}catch(e){next(e);}});
r.post("/cases/:id/sync",async(req,res,next)=>{const c=await import("../../config/db.js").then(m=>m.default);const found=await c.query("SELECT cnr_number FROM cases WHERE id=$1 AND lawyer_id=$2",[req.params.id,req.lawyer.id]);if(!found.rows[0]?.cnr_number)return res.status(404).json({error:"Imported case not found"});try{const data=await provider.fetchCaseByCnr(found.rows[0].cnr_number);const row=await repo.importCase(req.lawyer.id,data);res.status(200).json({mock:provider.isMockConfigured(),case:row});}catch(e){next(e);}});
r.get("/cases/:id/sync-history",async(req,res,next)=>{try{res.status(200).json(await repo.history(req.lawyer.id,req.params.id));}catch(e){next(e);}});
export default r;
