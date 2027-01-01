import { NextRequest, NextResponse } from 'next/server';
export type JsonBodyResult<T> = { ok: true; data: T } | { ok: false; response: NextResponse };
export function validateMutationHeaders(request: NextRequest, maxBytes: number): NextResponse | null {
 const type=request.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase();
 if(type!=='application/json')return NextResponse.json({error:'Content-Type must be application/json.'},{status:415,headers:{'Cache-Control':'no-store'}});
 if(request.headers.get('sec-fetch-site')==='cross-site')return NextResponse.json({error:'Cross-origin requests are not accepted.'},{status:403,headers:{'Cache-Control':'no-store'}});
 const origin=request.headers.get('origin');
 if(origin){try{if(new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:'Cross-origin requests are not accepted.'},{status:403,headers:{'Cache-Control':'no-store'}})}catch{return NextResponse.json({error:'Invalid request origin.'},{status:400,headers:{'Cache-Control':'no-store'}})}}
 const length=request.headers.get('content-length');
 if(length!==null){const bytes=Number(length);if(!Number.isSafeInteger(bytes)||bytes<0)return NextResponse.json({error:'Invalid request size.'},{status:400,headers:{'Cache-Control':'no-store'}});if(bytes>maxBytes)return NextResponse.json({error:'Request body is too large.'},{status:413,headers:{'Cache-Control':'no-store'}})}
 return null;
}
export async function readBoundedJson<T extends Record<string,unknown>>(request:NextRequest,maxBytes=16384):Promise<JsonBodyResult<T>>{
 const headerError=validateMutationHeaders(request,maxBytes);if(headerError)return{ok:false,response:headerError};
 try{const raw=await request.text();if(new TextEncoder().encode(raw).byteLength>maxBytes)return{ok:false,response:NextResponse.json({error:'Request body is too large.'},{status:413,headers:{'Cache-Control':'no-store'}})};const parsed:unknown=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return{ok:false,response:NextResponse.json({error:'Request body must be a JSON object.'},{status:400,headers:{'Cache-Control':'no-store'}})};return{ok:true,data:parsed as T}}catch{return{ok:false,response:NextResponse.json({error:'Invalid JSON request body.'},{status:400,headers:{'Cache-Control':'no-store'}})}}
}
export function parseBoundedLimit(value:string|null,fallback=50,maximum=100):number{if(value===null||!/^\d+$/.test(value.trim()))return fallback;const n=Number(value);return Number.isSafeInteger(n)?Math.min(maximum,Math.max(1,n)):fallback}
