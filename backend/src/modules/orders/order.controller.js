import * as repo from "./order.repository.js";
function fail(next,status,message){next(Object.assign(new Error(message),{statusCode:status}));}
const id=v=>/^\d+$/.test(v||"")?Number(v):null;
export async function create(req,res,next){const cid=id(req.params.caseId);if(!cid)return fail(next,400,"Invalid case ID");try{const r=await repo.create(req.lawyer.id,cid,req.body||{});if(!r)return fail(next,404,"Case not found");res.status(201).json(r);}catch(e){next(e);}}
export async function list(req,res,next){const cid=id(req.params.caseId);if(!cid)return fail(next,400,"Invalid case ID");try{res.status(200).json(await repo.list(req.lawyer.id,cid));}catch(e){next(e);}}
export async function getOne(req,res,next){const cid=id(req.params.caseId),oid=id(req.params.orderId);if(!cid||!oid)return fail(next,400,"Invalid ID");try{const r=await repo.get(req.lawyer.id,cid,oid);if(!r)return fail(next,404,"Order not found");res.status(200).json(r);}catch(e){next(e);}}
export async function update(req,res,next){const cid=id(req.params.caseId),oid=id(req.params.orderId);if(!cid||!oid)return fail(next,400,"Invalid ID");try{const r=await repo.update(req.lawyer.id,cid,oid,req.body||{});if(!r)return fail(next,404,"Order not found");res.status(200).json(r);}catch(e){next(e);}}
export async function remove(req,res,next){const cid=id(req.params.caseId),oid=id(req.params.orderId);if(!cid||!oid)return fail(next,400,"Invalid ID");try{const r=await repo.remove(req.lawyer.id,cid,oid);if(!r)return fail(next,404,"Order not found");res.status(204).end();}catch(e){next(e);}}
