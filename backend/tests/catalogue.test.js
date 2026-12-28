import test from "node:test";
import assert from "node:assert/strict";
import ServiceCategory from "../models/serviceCategory.js";
import Service from "../models/service.js";
import { publicGetServiceBySlug } from "../controllers/catalogueController.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("publicGetServiceBySlug returns 404 for hidden/inactive or missing services", async () => {
  const origCatCount = ServiceCategory.countDocuments;
  const origSvcCount = Service.countDocuments;
  const origFindOne = Service.findOne;
  let capturedFilter = null;

  ServiceCategory.countDocuments = async () => 4;
  Service.countDocuments = async () => 17;
  Service.findOne = (filter) => {
    capturedFilter = filter;
    return {
      populate: () => ({
        lean: async () => null,
      }),
    };
  };

  try {
    const res = createMockRes();
    await publicGetServiceBySlug({ params: { slug: "hidden-service" } }, res);
    assert.equal(capturedFilter.slug, "hidden-service");
    assert.equal(capturedFilter.isActive, true);
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.success, false);
  } finally {
    ServiceCategory.countDocuments = origCatCount;
    Service.countDocuments = origSvcCount;
    Service.findOne = origFindOne;
  }
});

test("ServiceCategory and Service schemas enforce isActive boolean flag", () => {
  const catPath = ServiceCategory.schema.path("isActive");
  const svcPath = Service.schema.path("isActive");
  assert.ok(catPath, "ServiceCategory should have isActive field");
  assert.ok(svcPath, "Service should have isActive field");
});
