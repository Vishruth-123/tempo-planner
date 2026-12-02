import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { AssistantError, askAssistant, readAssistantRequest, validateImage } from '../../../lib/assistant';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){return json({configured:!!(env as unknown as Record<string,string>).GEMINI_API_KEY});}
// Persistent counters limit requests across Worker instances. Billing is controlled in Google AI Studio.
async function reserveRequest(userId:string) {
  const db=(env as unknown as {DB:D1Database}).DB;
  if(!db)throw new AssistantError('Planner storage is unavailable. Try again later.',503);
  await db.prepare('CREATE TABLE IF NOT EXISTS assistant_usage (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL)').run();
  const day=new Date().toISOString().slice(0,10);
  for(const [bucket,limit] of [[`user:${userId}:${day}`,30],[`site:${day}`,200]] as const) {
    const result=await db.prepare('INSERT INTO assistant_usage (bucket,count) VALUES (?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<? RETURNING count').bind(bucket,limit).first();
    if(!result)throw new AssistantError('Tempo’s daily chat allowance is used up. Try again after midnight UTC. Your calendar is unchanged.',429);
  }
}
export async function POST(req:Request) {
  const user=await getChatGPTUser();if(!user)return json({error:'Sign in to use the assistant and save your planner.'},401);
  const config=env as unknown as Record<string,string>;
  if(!config.GEMINI_API_KEY)return json({error:'AI is not connected on this server. Add GEMINI_API_KEY to its environment settings. A key in your local .dev.vars only connects your local copy. No calendar item was created.'},503);
  try {
    const input=await readAssistantRequest(req);if(input.image)validateImage(input.image);
    await reserveRequest(user.userId);
    return json(await askAssistant(input,config.GEMINI_API_KEY,config.GEMINI_MODEL||'gemini-2.5-flash'));
  }catch(error){if(error instanceof AssistantError)return json({error:error.message},error.status);return json({error:'The assistant could not complete this request. Your calendar is unchanged.'},500);}
}
