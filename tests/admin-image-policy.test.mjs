import test from "node:test";
import assert from "node:assert/strict";
import { parseOrder, scaledDimensions, isUuid, MAX_UPLOAD_BYTES } from "../src/app/admin/products/[id]/images/imagePolicy.ts";
test("gallery position accepts only bounded non-negative integers",()=>{
  for(const value of ["","-1","1.5","1e3","junk","1000001",null])assert.equal(parseOrder(value),null);
  assert.equal(parseOrder("0"),0);assert.equal(parseOrder("1000000"),1000000);
});
test("image dimensions keep proportions and never upscale",()=>{
  assert.deepEqual(scaledDimensions(3000,2000),{width:1600,height:1067});
  assert.deepEqual(scaledDimensions(500,1000),{width:500,height:1000});
  assert.deepEqual(scaledDimensions(1000,4000),{width:400,height:1600});
  assert.throws(()=>scaledDimensions(0,100));
  assert.ok(MAX_UPLOAD_BYTES<1024*1024);
  assert.ok(isUuid("11111111-1111-4111-8111-111111111111"));
  assert.equal(isUuid("../admin"),false);
});
