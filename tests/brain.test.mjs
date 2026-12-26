import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const originalFetch = globalThis.fetch;
const url = "https://pelo.example/api/chat";
const request = (body={messages:[{role:"user",content:"connection test"}]}) =>
  new Request(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const env={OPENAI_API_KEY:"test-key-not-real"};
test("health checks key presence without calling provider and is not cached", async()=>{
  globalThis.fetch=async()=>{throw new Error("must not call provider")};
  try {
    const res=await worker.fetch(new Request("https://pelo.example/api/health"),env);
    assert.equal(res.headers.get("cache-control"),"no-store");
    assert.equal((await res.json()).aiConfigured,true);
  }finally{globalThis.fetch=originalFetch}
});
test("missing API key returns a distinct error",async()=>{
  const res=await worker.fetch(request(),{});
  assert.equal(res.status,503);
  assert.equal((await res.json()).code,"API_KEY_MISSING");
});
test("malformed and empty inputs do not call OpenAI",async()=>{
  globalThis.fetch=async()=>{throw new Error("must not call provider")};
  try{
    for(const body of [null,{}, {messages:[{role:"user",content:"   "}]}]){
      const res=await worker.fetch(request(body),env);
      assert.equal(res.status,400);
    }
  }finally{globalThis.fetch=originalFetch}
});
test("provider error classifications do not leak raw provider error text",async()=>{
  try{
    for(const [status,providerCode,expected,providerType] of [
      [401,"invalid_api_key","API_KEY_REJECTED"],
      [429,"insufficient_quota","API_BILLING"],
      [429,"credit_balance_exhausted","API_BILLING","insufficient_quota"],
      [429,"unrecognised_quota_code","API_BILLING","insufficient_quota"],
      [429,"rate_limit_exceeded","RATE_LIMIT"],
      [403,"forbidden","MODEL_ACCESS"],
      [404,"model_not_found","MODEL_ACCESS"],
      [400,"invalid_request_error","INVALID_PROVIDER_REQUEST"],
      [503,"server_error","PROVIDER_UNAVAILABLE"]
    ]){
      globalThis.fetch=async()=>Response.json({error:{code:providerCode,type:providerType,message:"PRIVATE_PROVIDER_DETAIL"}},{status});
      const res=await worker.fetch(request(),env);
      const json=await res.json();
      assert.equal(res.status,502);
      assert.equal(json.code,expected);
      assert.equal(json.providerStatus,status);
      assert.equal(JSON.stringify(json).includes("PRIVATE_PROVIDER_DETAIL"),false);
    }
  }finally{globalThis.fetch=originalFetch}
});
test("successful response parses output and explicitly disables response storage",async()=>{
  globalThis.fetch=async(endpoint,options)=>{
    assert.equal(endpoint,"https://api.openai.com/v1/responses");
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,"gpt-6-luna");
    assert.equal(payload.store,false);
    assert.equal(payload.max_output_tokens,500);
    return Response.json({output:[{type:"message",content:[{type:"output_text",text:"PELO_CONNECTED 39"}]}]});
  };
  try{
    const res=await worker.fetch(request(),env);
    assert.equal(res.status,200);
    assert.equal((await res.json()).reply,"PELO_CONNECTED 39");
  }finally{globalThis.fetch=originalFetch}
});
test("empty or incomplete responses are distinguished from successful chat",async()=>{
  globalThis.fetch=async()=>Response.json({status:"incomplete",output:[]});
  try {
    const res=await worker.fetch(request(),env);
    assert.equal(res.status,502);
    assert.equal((await res.json()).code,"INCOMPLETE_RESPONSE");
  }finally{globalThis.fetch=originalFetch}
});
test("network errors are classified without exposing raw exception details",async()=>{
  globalThis.fetch=async()=>{throw Error("PRIVATE_EXCEPTION_DETAIL")};
  try{
    const json=await (await worker.fetch(request(),env)).json();
    assert.equal(json.code,"PROVIDER_UNREACHABLE");
    assert.equal(JSON.stringify(json).includes("PRIVATE_EXCEPTION_DETAIL"),false);
  }finally{globalThis.fetch=originalFetch}
});
test("non-chat API routes return JSON 404, missing assets return 503",async()=>{
  assert.equal((await worker.fetch(new Request("https://pelo.example/api/missing"),env)).status,404);
  assert.equal((await worker.fetch(new Request("https://pelo.example/"),env)).status,503);
});
