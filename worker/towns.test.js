import { test } from "node:test";
import assert from "node:assert/strict";
import { nearestTown, OUTSIDE_AREA } from "./towns.js";

test("a point in a town's downtown belongs to that town", () => {
  assert.equal(nearestTown(43.8381, -79.0868), "Pickering"); // Pickering GO station area
  assert.equal(nearestTown(43.8971, -78.8658), "Oshawa"); // Oshawa city hall area
  assert.equal(nearestTown(44.1056, -78.9447), "Port Perry"); // Queen Street
  assert.equal(nearestTown(43.9493, -78.2920), "Port Hope"); // Walton Street
});

test("a point between towns goes to the closer one", () => {
  assert.equal(nearestTown(43.912, -78.75), "Courtice");
  assert.equal(nearestTown(43.912, -78.72), "Bowmanville");
});

test("distance is measured on the ground, not in degrees", () => {
  // Cannington is about 2 km closer on the ground, but Beaverton is closer in raw degrees.
  assert.equal(nearestTown(44.34, -79.14), "Cannington");
});

test("points beyond 15 km from every town are outside the area", () => {
  assert.equal(nearestTown(43.6532, -79.3832), OUTSIDE_AREA); // downtown Toronto
  assert.equal(nearestTown(44.3091, -78.3197), OUTSIDE_AREA); // Peterborough
  assert.equal(nearestTown(-43.8971, 78.8658), OUTSIDE_AREA);
  assert.equal(OUTSIDE_AREA, "Outside our area");
});
