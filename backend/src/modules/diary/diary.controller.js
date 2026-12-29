import * as repo from "./diary.repository.js";
import { isValidDate, todayInKolkata } from "../../utils/date.js";
function fail(next,status,message){next(Object.assign(new Error(message),{statusCode:status}));}
export async function get(req,res,next){
 const today=todayInKolkata();
 let date=req.originalUrl.split("?")[0].endsWith("/today")?today:(req.query.date||null);
 let from=req.query.from||null,to=req.query.to||null,court=req.query.court||"";
 if(req.originalUrl.split("?")[0].endsWith("/upcoming")) { from=today; to="9999-12-31"; date=null; }
 if(req.originalUrl.split("?")[0].endsWith("/historical")) { from="0001-01-01"; to=today; date=null; }
 if(date&&!isValidDate(date))return fail(next,400,"Invalid date");
 if((from&&!isValidDate(from))||(to&&!isValidDate(to)))return fail(next,400,"Invalid date range");
 try{res.status(200).json(await repo.diary(req.lawyer.id,{date,from,to,court,upcoming:req.path==="/upcoming",historical:req.path==="/historical"}));}catch(e){next(e);}
}
