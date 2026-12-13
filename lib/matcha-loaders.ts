/** Extra loaders: matcha / xenon / goo / poly */

const DEC = `local B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
local function dec(data)
data=string.gsub(data,'[^'..B..'=]','')
return (data:gsub('.',function(x)
if x=='=' then return '' end
local r,f='',(B:find(x)-1)
for i=6,1,-1 do r=r..(f%2^i-f%2^(i-1)>0 and '1' or '0') end
return r
end):gsub('%d%d%d?%d?%d?%d?%d?%d?',function(x)
if #x~=8 then return '' end
local c=0
for i=1,8 do c=c+(x:sub(i,i)=='1' and 2^(8-i) or 0) end
return string.char(c)
end))
end`;

/** Matcha: shuffle base64 slices of FULL source (byte-safe), reassemble, load */
export function buildMatchaLoader(source: string, id: string): string {
  const b64 = Buffer.from(source, "utf8").toString("base64");
  const size = 64;
  const parts: string[] = [];
  for (let i = 0; i < b64.length; i += size) parts.push(b64.slice(i, i + size));
  if (parts.length === 0) parts.push("");

  const order = parts.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const shuffled = order.map((i) => parts[i]);
  // inv[originalIndex] = shuffledIndex (0-based)
  const inv: number[] = new Array(order.length);
  order.forEach((orig, shPos) => {
    inv[orig] = shPos;
  });

  const C = shuffled.map((c) => JSON.stringify(c)).join(",");
  // 1-based positions into C for each original slot
  const I = inv.map((p) => p + 1).join(",");

  return `--[[ EMORCE MATCHA · ${id} ]]
${DEC}
local C={${C}}
local I={${I}}
local o={}
for i=1,#I do o[i]=C[I[i]] end
local S=table.concat(o)
local src=dec(S)
local L=loadstring or load
local F,E=L(src)
if not F then error("EmorceHub: matcha fail: "..tostring(E),0) end
return F()
`;
}

/** Xenon: XOR rolling + hex */
export function buildXenonLoader(source: string, id: string): string {
  const key = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  const bytes = Buffer.from(source, "utf8");
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    out.push(bytes[i] ^ key[i % key.length] ^ ((i * 31) & 0xff));
  }
  const hex = Buffer.from(out).toString("hex");
  return `--[[ EMORCE XENON · ${id} ]]
local K={${key.join(",")}}
local H=${JSON.stringify(hex)}
local function unhex(h)
  local t={}
  for i=1,#h,2 do t[#t+1]=string.char(tonumber(h:sub(i,i+1),16) or 0) end
  return table.concat(t)
end
local function bx(a,b)
  if bit32 then return bit32.bxor(a,b) end
  local r,p=0,1
  a=a%256;b=b%256
  while a>0 or b>0 do
    local ab,bb=a%2,b%2
    if ab~=bb then r=r+p end
    a=(a-ab)/2;b=(b-bb)/2;p=p*2
  end
  return r
end
local raw=unhex(H)
local o={}
for i=1,#raw do
  local b=string.byte(raw,i)
  o[i]=string.char(bx(bx(b,K[((i-1)%#K)+1]),((i-1)*31)%256))
end
local src=table.concat(o)
local L=loadstring or load
local F,E=L(src)
if not F then error("EmorceHub: xenon fail: "..tostring(E),0) end
return F()
`;
}

/** Goo: double base64 */
export function buildGooLoader(source: string, id: string): string {
  const outer = Buffer.from(
    Buffer.from(source, "utf8").toString("base64"),
    "utf8"
  ).toString("base64");
  const parts: string[] = [];
  for (let i = 0; i < outer.length; i += 80) parts.push(outer.slice(i, i + 80));
  const table = parts.map((c) => JSON.stringify(c)).join(",");
  return `--[[ EMORCE GOO · ${id} ]]
${DEC}
local P={${table}}
local S=table.concat(P)
local T=dec(S)
local C=dec(T)
local L=loadstring or load
local F,E=L(C)
if not F then error("EmorceHub: goo fail: "..tostring(E),0) end
return F()
`;
}

export function buildPolyLoader(source: string, id: string): string {
  return buildGooLoader(source, id);
}
