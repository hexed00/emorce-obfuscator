/** Extra Emorce loaders inspired by community obfuscator styles */

export function buildMatchaLoader(source: string, id: string): string {
  const parts: string[] = [];
  const chunk = 180;
  for (let i = 0; i < source.length; i += chunk) parts.push(source.slice(i, i + chunk));
  const order = parts.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const shuffled = order.map((i) => parts[i]);
  const inv = new Array(order.length);
  order.forEach((o, i) => (inv[o] = i));
  const b64chunks = shuffled.map((p) => Buffer.from(p, "utf8").toString("base64"));
  return `-- Emorce · MATCHA\nlocal _id=${JSON.stringify(id)}\nlocal C={${b64chunks.map((c) => JSON.stringify(c)).join(",")}}\nlocal I={${inv.join(",")}}\nlocal B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'\nlocal function d(s)\ns=s:gsub('[^'..B..'=]','')\nreturn (s:gsub('.',function(x)\nif x=='=' then return '' end\nlocal r,f='',(B:find(x)-1)\nfor i=6,1,-1 do r=r..(f%2^i-f%2^(i-1)>0 and '1' or '0') end\nreturn r\nend):gsub('%d%d%d?%d?%d?%d?%d?%d?',function(x)\nif #x~=8 then return '' end\nlocal c=0\nfor i=1,8 do c=c+(x:sub(i,i)=='1' and 2^(8-i) or 0) end\nreturn string.char(c)\nend))\nend\nlocal o={}\nfor i=1,#I do o[I[i]+1]=d(C[i]) end\nlocal src=table.concat(o)\nlocal fn,err=loadstring(src)\nif not fn then error("matcha fail") end\nreturn fn()\n`;
}

export function buildXenonLoader(source: string, id: string): string {
  const key = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  const bytes = Buffer.from(source, "utf8");
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) out.push(bytes[i] ^ key[i % key.length] ^ ((i * 31) & 0xff));
  const hex = Buffer.from(out).toString("hex");
  return `-- Emorce · XENON\nlocal _id=${JSON.stringify(id)}\nlocal K={${key.join(",")}}\nlocal H=${JSON.stringify(hex)}\nlocal function unhex(h)\nlocal t={}\nfor i=1,#h,2 do t[#t+1]=string.char(tonumber(h:sub(i,i+1),16)) end\nreturn table.concat(t)\nend\nlocal raw=unhex(H)\nlocal o={}\nfor i=1,#raw do\nlocal b=string.byte(raw,i)\no[i]=string.char(bit32.bxor(b,K[((i-1)%#K)+1],bit32.band((i-1)*31,255)))\nend\nlocal src=table.concat(o)\nlocal fn,err=loadstring(src)\nif not fn then error("xenon fail") end\nreturn fn()\n`;
}

export function buildGooLoader(source: string, id: string): string {
  let s = Buffer.from(source, "utf8").toString("base64");
  s = Buffer.from(s, "utf8").toString("base64");
  const junk = Array.from({ length: 8 }, (_, i) => `local _j${i}=${Math.floor(Math.random() * 99999)}`).join("\n");
  return `-- Emorce · GOO\nlocal _id=${JSON.stringify(id)}\n${junk}\nlocal B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'\nlocal function b64(data)\ndata=string.gsub(data,'[^'..B..'=]','')\nreturn (data:gsub('.',function(x)\nif(x=='=') then return '' end\nlocal r,f='',(B:find(x)-1)\nfor i=6,1,-1 do r=r..(f%2^i-f%2^(i-1)>0 and '1' or '0') end\nreturn r;\nend):gsub('%d%d%d?%d?%d?%d?%d?%d?',function(x)\nif(#x~=8) then return '' end\nlocal c=0\nfor i=1,8 do c=c+(x:sub(i,i)=='1' and 2^(8-i) or 0) end\nreturn string.char(c)\nend))\nend\nlocal p=${JSON.stringify(s)}\nlocal src=b64(b64(p))\nlocal fn,err=loadstring(src)\nif not fn then error("goo fail") end\nreturn fn()\n`;
}

export function buildPolyLoader(source: string, id: string): string {
  const inner = Buffer.from(source, "utf8").toString("base64");
  const key = 0x5a ^ (id.charCodeAt(0) || 90);
  const chars = Array.from(inner).map((c, i) => c.charCodeAt(0) ^ key ^ (i & 0xff));
  const packed = Buffer.from(chars).toString("base64");
  return `-- Emorce · POLY\nlocal _id=${JSON.stringify(id)}\nlocal K=${key}\nlocal P=${JSON.stringify(packed)}\nlocal B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'\nlocal function b64(data)\ndata=string.gsub(data,'[^'..B..'=]','')\nreturn (data:gsub('.',function(x)\nif(x=='=') then return '' end\nlocal r,f='',(B:find(x)-1)\nfor i=6,1,-1 do r=r..(f%2^i-f%2^(i-1)>0 and '1' or '0') end\nreturn r;\nend):gsub('%d%d%d?%d?%d?%d?%d?%d?',function(x)\nif(#x~=8) then return '' end\nlocal c=0\nfor i=1,8 do c=c+(x:sub(i,i)=='1' and 2^(8-i) or 0) end\nreturn string.char(c)\nend))\nend\nlocal raw=b64(P)\nlocal o={}\nfor i=1,#raw do o[i]=string.char(bit32.bxor(string.byte(raw,i),K,bit32.band(i-1,255))) end\nlocal src=b64(table.concat(o))\nlocal fn,err=loadstring(src)\nif not fn then error("poly fail") end\nreturn fn()\n`;
}
