import pool from "../../config/db.js";
async function owned(client,lawyerId,caseId){
 const r=await client.query("SELECT id FROM cases WHERE id=$1 AND lawyer_id=$2",[caseId,lawyerId]); return r.rows[0];
}
export async function create(lawyerId,caseId,data){
 const c=await pool.connect(); try{await c.query("BEGIN");if(!await owned(c,lawyerId,caseId))return null;const r=await c.query(`INSERT INTO orders(case_id,order_date,order_title,order_type,order_summary,document_url,source,external_reference)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,[caseId,data.order_date||null,data.order_title||null,data.order_type||null,data.order_summary||null,data.document_url||null,data.source||"manual",data.external_reference||null]);await c.query("COMMIT");return r.rows[0];}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
export async function list(lawyerId,caseId){
 const r=await pool.query(`SELECT o.* FROM orders o JOIN cases c ON c.id=o.case_id WHERE c.lawyer_id=$1 AND o.case_id=$2 ORDER BY o.order_date DESC NULLS LAST,o.id DESC`,[lawyerId,caseId]);return r.rows;
}
export async function get(lawyerId,caseId,id){
 const r=await pool.query(`SELECT o.* FROM orders o JOIN cases c ON c.id=o.case_id WHERE c.lawyer_id=$1 AND o.case_id=$2 AND o.id=$3`,[lawyerId,caseId,id]);return r.rows[0]||null;
}
export async function update(lawyerId,caseId,id,data){
 const allowed=["order_date","order_title","order_type","order_summary","document_url","source","external_reference"];const fields=Object.keys(data).filter(k=>allowed.includes(k));if(!fields.length)return null;
 const c=await pool.connect();try{await c.query("BEGIN");if(!await owned(c,lawyerId,caseId))return null;
 const setSql=fields.map((k,i)=>`${k}=$${i+1}`).join(",");
 const r=await c.query(`UPDATE orders SET ${setSql},updated_at=NOW() WHERE id=$${fields.length+1} AND case_id=$${fields.length+2} RETURNING *`,[...fields.map(k=>data[k]),id,caseId]);await c.query("COMMIT");return r.rows[0]||null;}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
export async function remove(lawyerId,caseId,id){
 const c=await pool.connect();try{await c.query("BEGIN");if(!await owned(c,lawyerId,caseId))return null;const r=await c.query("DELETE FROM orders WHERE id=$1 AND case_id=$2 RETURNING id",[id,caseId]);await c.query("COMMIT");return r.rows[0]||null;}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
