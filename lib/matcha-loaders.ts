/** Extra loaders: matcha / xenon / goo / poly — fixed matcha inverse + base64 */

/** Matcha-style: chunk shuffle + string table + loadstring barrier */
export function buildMatchaLoader(source: string, id: string): string {
  const parts: string[] = [];
  const chunk = 120;
  for (let i = 0; i < source.length; i += chunk) {
    parts.push(source.slice(i, i + chunk));
  }
  if (parts.length === 0) parts.push("");
  const order = parts.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const shuffled = order.map((i) => parts[i]);
  const inv = new Array(order.length);
  order.forEach((orig, shuffledPos) => {
    inv[orig] = shuffledPos;
  });
  const b64chunks = shuffled.map((p) => Buffer.from(p, "utf8").toString("base64"));
  const invLit = inv.map((p) => p + 1).join(",");
  return `-- Emorce · MATCHA
local _id=${JSON.stringify(id)}
local C={${b64chunks.map((c) => JSON.stringify(c)).join(",")}}
local I={${invLit}}
local function d(s)
  local b='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  s=(s or ''):gsub('%s','')
  s=s:gsub('[^'..b..'=]','')
  local t={}
  local function bits(x)
    if x=='=' then return '' end
    local f=(b:find(x,1,true) or 1)-1
    local r=''
    for i=6,1,-1 do
      local p=2^(i-1)
      if f>=p then r=r..'1'; f=f-p else r=r..'0' end
    end
    return r
  end
  local bitstr=s:gsub('.',bits)
  for i=1,#bitstr,8 do
    local x=bitstr:sub(i,i+7)
    if #x==8 then
      local c=0
      for j=1,8 do
        if x:sub(j,j)=='1' then c=c+2^(8-j) end
      end
      t[#t+1]=string.char(c)
    end
  end
  return table.concat(t)
end
local o={}
for orig=1,#I do
  local pos=I[orig]
  o[orig]=d(C[pos])
end
local src=table.concat(o)
local L=loadstring or load
local fn,err=L(src)
if type(fn)~='function' then
  error("EmorceHub: matcha fail: "..tostring(err),0)
end
return fn()
`;
}

/** Xenon-style: XOR rolling + hex pack */
export function buildXenonLoader(source: string, id: string): string {
  const key = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  const bytes = Buffer.from(source, "utf8");
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    out.push(bytes[i] ^ key[i % key.length] ^ ((i * 31) & 0xff));
  }
  const hex = Buffer.from(out).toString("hex");
  const keyLit = key.join(",");
  return `-- Emorce · XENON
local _id=${JSON.stringify(id)}
local K={${keyLit}}
local H=${JSON.stringify(hex)}
local function unhex(h)
  local t={}
  for i=1,#h,2 do t[#t+1]=string.char(tonumber(h:sub(i,i+1),16)) end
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
  o[i]=string.char(bx(bx(b, K[((i-1)%#K)+1]), ((i-1)*31)%256))
end
local src=table.concat(o)
local L=loadstring or load
local fn,err=L(src)
if type(fn)~='function' then error("EmorceHub: xenon fail: "..tostring(err),0) end
return fn()
`;
}

/** Goo-style: multi-layer base64 + junk */
export function buildGooLoader(source: string, id: string): string {
  const outer = Buffer.from(Buffer.from(source, "utf8").toString("base64"), "utf8").toString("base64");
  const parts: string[] = [];
  for (let i = 0; i < outer.length; i += 80) parts.push(outer.slice(i, i + 80));
  const table = parts.map((c) => JSON.stringify(c)).join(",");
  return `-- Emorce · GOO
local _id=${JSON.stringify(id)}
local P={${table}}
local B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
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
end
local S=table.concat(P)
local T=dec(S)
local C=dec(T)
local L=loadstring or load
local F,E=L(C)
if not F then error("EmorceHub: goo fail: "..tostring(E),0) end
return F()
`;
}

/** Poly: double-encoded outer */
export function buildPolyLoader(source: string, id: string): string {
  return buildGooLoader(source, id);
}
