import { describe, expect, test } from 'bun:test';
import { NextRequest } from 'next/server';
import { parseBoundedLimit, validateMutationHeaders } from './api-request-guard';
const request=(headers:Record<string,string>={})=>new NextRequest('https://geargeekz.example/api/test',{method:'POST',headers:{'content-type':'application/json',...headers}});
describe('API mutation request boundary',()=>{
 test('requires JSON content type',()=>expect(validateMutationHeaders(request({'content-type':'text/plain'}),4096)?.status).toBe(415));
 test('rejects cross-site metadata and mismatched origins',()=>{expect(validateMutationHeaders(request({'sec-fetch-site':'cross-site'}),4096)?.status).toBe(403);expect(validateMutationHeaders(request({origin:'https://attacker.example'}),4096)?.status).toBe(403)});
 test('accepts same-origin JSON and requests without browser origin metadata',()=>{expect(validateMutationHeaders(request({origin:'https://geargeekz.example'}),4096)).toBeNull();expect(validateMutationHeaders(request(),4096)).toBeNull()});
 test('rejects malformed and oversized declared lengths',()=>{expect(validateMutationHeaders(request({'content-length':'-1'}),4096)?.status).toBe(400);expect(validateMutationHeaders(request({'content-length':'5000'}),4096)?.status).toBe(413)});
});
describe('bounded admin pagination',()=>{
 test('uses safe defaults for absent or invalid values',()=>{expect(parseBoundedLimit(null)).toBe(50);expect(parseBoundedLimit('nope')).toBe(50);expect(parseBoundedLimit('-5')).toBe(50)});
 test('clamps positive values to configured maximum',()=>{expect(parseBoundedLimit('25')).toBe(25);expect(parseBoundedLimit('999999')).toBe(100);expect(parseBoundedLimit('0')).toBe(1)});
});
