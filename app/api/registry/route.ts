import { env } from 'cloudflare:workers'
import { portalUser } from '../../portal-session'
import { RegistryError, registry, digest } from '../../../lib/registry.mjs'
export const dynamic = 'force-dynamic'
const send=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
export async function POST(req:Request) {
  if(req.headers.get('x-campus')!=='portal'||!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return send({error:'Use the CampusPass portal.'},403)
  try{
    if(!env.DB)return send({error:'Student records are temporarily unavailable.'},503)
    const user=await portalUser(env.DB,req)
    if(!user)return send({error:'Sign in to open CampusPass.'},401)
    const admin=await env.DB.prepare('SELECT email FROM portal_accounts WHERE admin = 1').first<string>('email')
    const owner=admin ? await digest(admin) : ''
    if(Number(req.headers.get('content-length'))>195000)return send({error:'The photo is too large.'},413)
    const s=await req.text()
    if(s.length>195000)return send({error:'Request too large.'},413)
    return send(await registry(env.DB,user,JSON.parse(s),owner))
  }catch(e){
    if(e instanceof RegistryError)return send({error:e.message},e.status)
    if(/UNIQUE constraint/i.test(String(e)))return send({error:'That registration number, admission number, sign-in email or NFC card is already in use.'},409)
    return send({error:'Could not complete this request. Refresh and try again.'},500)
  }
}
