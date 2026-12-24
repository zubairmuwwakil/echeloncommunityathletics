/* "Find gyms near me". The visitor's coordinates stay in this module's memory: they are never
   stored, logged, put in a URL or sent to analytics. The only request that carries them is
   POST /api/location, made when the visitor presses "Save my location". */

import { LOCATION_CONSENT_VERSION } from "../../worker/location-consent.js";

const ID_KEY = "echelon-location-id";
const DECLINED_KEY = "echelon-location-declined";
const REQUEST_TIMEOUT_MS = 15_000;

const root = document.querySelector<HTMLElement>("[data-gym-finder]");
const list = document.querySelector<HTMLElement>("[data-gym-list]");
if (root && list) init(root, list);

function init(root: HTMLElement, list: HTMLElement) {
  const find = root.querySelector<HTMLButtonElement>("[data-find-gyms]")!;
  const findStatus = root.querySelector<HTMLElement>("[data-find-status]")!;
  const saved = root.querySelector<HTMLElement>("[data-saved-location]")!;
  const remove = root.querySelector<HTMLButtonElement>("[data-delete-location]")!;
  const saveStatus = root.querySelector<HTMLElement>("[data-save-status]")!;
  // Rendered only while saving is switched on (locationSavingEnabled in site.ts).
  const question = root.querySelector<HTMLElement>("[data-save-question]");

  const originalOrder = [...list.children] as HTMLElement[];
  let position: GeolocationCoordinates | null = null;
  let attempt = 0;

  /* Sorting */

  find.addEventListener("click", () => {
    say(saveStatus, "");
    if (!("geolocation" in navigator)) {
      showNormalOrder("Your browser can't share a location, so the programs are in their normal order.");
      return;
    }
    if (!cards().some((card) => gymPoint(card))) {
      showNormalOrder("We can't sort the current programs by distance right now.");
      return;
    }
    say(findStatus, "Finding your location…");
    // A slow answer to an earlier tap must not overwrite a newer one.
    const current = ++attempt;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (current !== attempt) return;
        position = coords;
        sortByDistance(coords);
        askToSave();
      },
      (error) => {
        if (current !== attempt) return;
        showNormalOrder(
          error.code === error.PERMISSION_DENIED
            ? "Your location wasn't shared, so the programs are in their normal order. You can allow location for this site in your browser settings."
            : error.code === error.TIMEOUT
              ? "Finding your location took too long, so the programs are in their normal order. Please try again."
              : "We couldn't find your location, so the programs are in their normal order. Please try again.",
          true,
        );
      },
      // Exact readings are only needed when the visitor may choose to save one.
      { enableHighAccuracy: Boolean(question), timeout: 15_000, maximumAge: 60_000 },
    );
  });

  // Read on each tap: the page script moves ended series out of this list.
  function cards() {
    return originalOrder.filter((card) => card.parentElement === list);
  }

  function sortByDistance(from: { latitude: number; longitude: number; accuracy: number }) {
    const measured = cards().map((card) => {
      const gym = gymPoint(card);
      return { card, km: gym ? distanceKm(from.latitude, from.longitude, gym.lat, gym.lng) : null };
    });
    for (const { card, km } of measured) showDistance(card, km);
    const near = measured.filter((m) => m.km !== null).sort((a, b) => a.km! - b.km!);
    const unknown = measured.filter((m) => m.km === null);
    list.append(...[...near, ...unknown].map((m) => m.card));

    const notes = ["Sorted by distance, closest first. Distances are in a straight line."];
    if (unknown.length) notes.push("Gyms we don't have a distance for are at the end.");
    if (from.accuracy > 5000) notes.push("Your device gave only a rough location, so distances may be off.");
    say(findStatus, notes.join(" "));
  }

  function showNormalOrder(message: string, error = false) {
    position = null;
    if (question) question.hidden = true;
    const current = cards();
    for (const card of current) showDistance(card, null);
    list.append(...current);
    say(findStatus, message, error);
  }

  /* Saving and deleting */

  // An entry made in this page view still has its ID if the browser refuses to store it.
  let unstoredId: string | null = null;
  const savedId = () => read(ID_KEY) ?? unstoredId;
  const showSaved = () => (saved.hidden = !savedId());
  showSaved();

  function askToSave() {
    // Without storage we couldn't offer deletion later, so we don't offer saving.
    if (!question || read(DECLINED_KEY) || !canStore()) return;
    question.querySelector<HTMLElement>("[data-replace-note]")!.hidden = !savedId();
    question.hidden = false;
  }

  question?.querySelector("[data-decline-save]")!.addEventListener("click", () => {
    write(DECLINED_KEY, "1");
    position = null;
    question.hidden = true;
    say(saveStatus, "Okay, we won't save your location.");
    saveStatus.focus();
  });

  question?.querySelector("[data-save-location]")!.addEventListener("click", async () => {
    if (!position) return;
    const { latitude: lat, longitude: lng, accuracy } = position;
    const id = savedId();
    setBusy(true);
    say(saveStatus, "Saving…");
    try {
      const result = await request("POST", { ...(id && { id }), lat, lng, accuracy, consentVersion: LOCATION_CONSENT_VERSION });
      if (typeof result.id !== "string" || !result.id) throw new Error("No entry ID");
      unstoredId = write(ID_KEY, result.id) ? null : result.id;
      position = null;
      question.hidden = true;
      showSaved();
      say(saveStatus, "Your location is saved.");
      saveStatus.focus();
    } catch {
      say(saveStatus, "We couldn't confirm that your location was saved. Please try again later.", true);
    } finally {
      setBusy(false);
    }
  });

  remove.addEventListener("click", async () => {
    const id = savedId();
    if (!id) {
      // Already deleted from another tab.
      showSaved();
      return;
    }
    setBusy(true);
    say(saveStatus, "Deleting…");
    try {
      await request("DELETE", { id });
      erase(ID_KEY);
      unstoredId = null;
      position = null;
      if (question) question.hidden = true;
      showSaved();
      say(saveStatus, "Your saved location is deleted.");
      saveStatus.focus();
    } catch {
      say(saveStatus, "We couldn't confirm that your location was deleted. Please try again.", true);
    } finally {
      setBusy(false);
    }
  });

  function setBusy(busy: boolean) {
    for (const button of root.querySelectorAll("button")) button.disabled = busy;
  }
}

function gymPoint(card: HTMLElement) {
  const { lat, lng } = card.dataset;
  return lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
}

function showDistance(card: HTMLElement, km: number | null) {
  const label = card.querySelector<HTMLElement>("[data-distance]");
  if (!label) return;
  label.hidden = km === null;
  label.textContent = km === null ? "" : km < 1 ? "less than 1 km away" : `about ${Math.round(km).toLocaleString("en-CA")} km away`;
}

/** Straight-line (great-circle) distance. */
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

function say(el: HTMLElement, message: string, error = false) {
  el.classList.toggle("error", error);
  el.textContent = message;
}

async function request(method: "POST" | "DELETE", body: object): Promise<{ ok: true; id?: unknown }> {
  const res = await fetch("/api/location", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const result = await res.json();
  if (!res.ok || result?.ok !== true) throw new Error(String(res.status));
  return result;
}

/* Browser storage can be blocked, which makes every call throw. */

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function erase(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was stored.
  }
}

function canStore() {
  const key = "echelon-storage-test";
  const works = write(key, "1");
  erase(key);
  return works;
}
