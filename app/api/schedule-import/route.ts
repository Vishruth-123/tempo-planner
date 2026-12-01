import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { readPdf,extractSchedule,ScheduleError } from '../../../lib/schedule-extraction';
export async function POST(request:Request) {
  if(!await getChatGPTUser())return Response.json({error:'Sign in before uploading a schedule.'},{status:401});
  const config=env as unknown as Record<string,string>;
  if(!config.GEMINI_API_KEY)return Response.json({error:'Schedule import needs GEMINI_API_KEY on this server. A key on your computer only enables your local site.'},{status:503});
  try{const bytes=await readPdf(request);const result=await extractSchedule(bytes,config.GEMINI_API_KEY,config.GEMINI_MODEL||'gemini-2.5-flash');return Response.json(result,{headers:{'Cache-Control':'no-store'}});}
  catch(error){return Response.json({error:error instanceof ScheduleError?error.message:'Could not read the schedule. Please try again.'},{status:error instanceof ScheduleError?error.status:500});}
}
