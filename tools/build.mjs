// Build script for impcraft-goods.
// Reads src/*.json (bilingual source) and compiles one LevelDB compendium per language.
// Usage: node tools/build.mjs
import { readFile, writeFile, rm, mkdir, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { compilePack } from "@foundryvtt/foundryvtt-cli";

const MODULE_ID = "impcraft-goods";
const LANGS = ["de", "en"];
const ROOT = path.resolve(import.meta.dirname, "..");

const QUALITY = {
  poor: { de: "ärmlich", en: "poor" },
  modest: { de: "bescheiden", en: "modest" },
  comfortable: { de: "komfortabel", en: "comfortable" },
  wealthy: { de: "wohlhabend", en: "wealthy" },
  aristocratic: { de: "aristokratisch", en: "aristocratic" }
};
const T = {
  quality: { de: "Qualität", en: "Quality" },
  effect: { de: "Effekt", en: "Effect" },
  heal: { de: "Heilung", en: "Healing" },
  feature: { de: "Besonderheit", en: "Feature" },
  commission: { de: "Auftragsarbeit: wird für den Käufer gefertigt.", en: "Commission: made to order for the buyer." }
};

/** Names of the use activity, chosen per item via `activity.verb`. */
const VERBS = {
  drink: { de: "Trinken", en: "Drink" },
  eat: { de: "Essen", en: "Eat" },
  apply: { de: "Auftragen", en: "Apply" },
  take: { de: "Einnehmen", en: "Take" },
  bind: { de: "Anlegen", en: "Bind" },
  light: { de: "Anzünden", en: "Light" },
  use: { de: "Benutzen", en: "Use" },
  read: { de: "Nachschlagen", en: "Consult" },
  study: { de: "Studieren", en: "Study" },
  smoke: { de: "Rauchen", en: "Smoke" }
};

/** Stable 16-char Foundry id derived from a seed, so UUIDs survive rebuilds. */
function stableId(...parts) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const hash = createHash("sha256").update(parts.join("|")).digest();
  let id = "";
  for (let i = 0; i < 16; i++) id += alphabet[hash[i] % alphabet.length];
  return id;
}

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function buildDescription(item, lang) {
  let html = `<p>${esc(item.description[lang])}</p>`;
  if (item.effect) {
    for ( const e of [item.effect, ...(item.extraEffects ?? [])] ) {
      html += `<p><strong>${T.effect[lang]}: ${esc(e.name[lang])}.</strong> ${esc(e.text[lang])}</p>`;
    }
  } else if (item.note) {
    html += `<p><strong>${T.effect[lang]}: ${esc(item.note.name[lang])}.</strong> ${esc(item.note.text[lang])}</p>`;
  }
  if (item.feature) html += `<p><strong>${T.feature[lang]}:</strong> ${esc(item.feature[lang])}</p>`;
  if (item.commission) html += `<p><em>${T.commission[lang]}</em></p>`;
  html += `<p class="${MODULE_ID}-quality"><em>${T.quality[lang]}: ${QUALITY[item.quality][lang]}</em></p>`;
  return html;
}

function buildEffect(item, lang, itemId, e = item.effect, idx = 0) {
  const id = idx ? stableId(MODULE_ID, item.key, "effect", String(idx)) : stableId(MODULE_ID, item.key, "effect");
  const flagKey = idx ? `${item.key}:${idx}` : item.key;
  return {
    _id: id,
    _key: `!items.effects!${itemId}.${id}`,
    name: e.name[lang],
    img: `modules/${MODULE_ID}/assets/icons/${item.pack}/${item.img}`,
    type: "base",
    system: {
      changes: e.changes.map(c => ({ key: c.key, type: c.type, value: c.value, phase: "initial", priority: null })),
      magical: false,
      rider: { statuses: [] }
    },
    transfer: !e.hours,
    disabled: false,
    start: null,
    duration: e.hours
      ? { value: e.hours, units: "hours", expiry: "turnStart", expired: false }
      : { value: null, units: "", expiry: null, expired: false },
    description: `<p>${esc(e.text[lang])}</p>`,
    tint: "#ffffff",
    statuses: [],
    showIcon: 1,
    origin: null,
    folder: null,
    sort: 0,
    flags: { [MODULE_ID]: { key: flagKey } }
  };
}

/** Hand-authored effect (status riders, enchantments) with localized name. */
function buildRawEffect(item, e, lang, itemId) {
  const data = structuredClone(e);
  return {
    type: "base", transfer: false, disabled: false, start: null, statuses: [], tint: "#ffffff",
    showIcon: 1, origin: null, folder: null, sort: 0,
    duration: { value: null, units: "", expiry: null, expired: false },
    ...data,
    _key: `!items.effects!${itemId}.${e._id}`,
    name: e.name[lang],
    description: e.description ? `<p>${esc(e.description[lang])}</p>` : "",
    img: e.img ?? `modules/${MODULE_ID}/assets/icons/${item.pack}/${item.img}`,
    flags: { [MODULE_ID]: { key: item.key } }
  };
}

function buildActivity(item, lang, effects) {
  const act = item.activity ?? {};
  const props = item.properties ?? [];
  const isDrink = props.includes("hydrating") && !props.includes("nutritious");
  const verb = act.verb ?? (isDrink ? "drink" : "eat");
  const isHeal = !!act.heal;
  const activityId = stableId(MODULE_ID, item.key, "activity");
  const activity = {
    _id: activityId,
    type: isHeal ? "heal" : "utility",
    name: VERBS[verb][lang],
    img: "",
    sort: 0,
    activation: act.minutes
      ? { type: "minute", value: act.minutes, condition: "", override: false }
      : { type: "action", value: 1, condition: "", override: false },
    consumption: {
      targets: item.reusable ? [] : [{ type: "itemUses", value: "1", target: "", scaling: {} }],
      scaling: { allowed: false, max: "" },
      spellSlot: true
    },
    description: { chatFlavor: "" },
    duration: item.effect
      ? { concentration: false, value: String(item.effect.hours), units: "hour", special: "", override: false }
      : { concentration: false, value: "", units: isHeal ? "inst" : "", special: "", override: false },
    effects: effects.map(e => ({ _id: e._id })),
    range: { units: (isHeal && !act.self) ? "touch" : "self", special: "", override: false },
    target: {
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
      affects: (isHeal && !act.self)
        ? { count: "1", type: "creature", choice: false, special: "" }
        : { count: "", type: "self", choice: false, special: "" },
      prompt: isHeal && !act.self,
      override: false
    },
    roll: { formula: "", name: "", prompt: false, visible: false },
    uses: { spent: 0, recovery: [], max: "" },
    visibility: { level: { min: null, max: null }, identifier: "" }
  };
  if (isHeal) {
    activity.healing = {
      number: act.heal.number ?? null, denomination: act.heal.denomination ?? null, bonus: act.heal.bonus ?? "",
      types: act.heal.types ?? ["healing"], custom: { enabled: !!act.heal.formula, formula: act.heal.formula ?? "" },
      scaling: { mode: "", number: null, formula: "" }
    };
  }
  return { [activityId]: activity };
}

function buildItem(item, lang, folderId) {
  const id = stableId(MODULE_ID, item.key, lang);
  const isLoot = item.itemType === "loot";
  const isEquipment = item.itemType === "equipment";
  const isContainer = item.itemType === "container";
  const isRaw = !!item.docType;
  const effects = item.effect
    ? [buildEffect(item, lang, id), ...(item.extraEffects ?? []).map((e, i) => buildEffect(item, lang, id, e, i + 1))]
    : (item.rawEffects ?? []).map(e => buildRawEffect(item, e, lang, id));
  const system = {
    description: { value: buildDescription(item, lang), chat: "" },
    source: { custom: "Impcraft Goods", book: "", page: "", license: "", rules: "2024" },
    identifier: item.key,
    quantity: item.quantity ?? 1,
    weight: { value: item.weight, units: "lb" },
    price: { value: item.price.value, denomination: item.price.denomination },
    rarity: item.rarity ?? "",
    identified: true,
    unidentified: { description: "" },
    container: null,
    properties: item.properties ?? []
  };
  if (isRaw) {
    // Weapon/ammo built on top of the dnd5e base item data (copied in src).
    const activities = structuredClone(item.activities ?? {});
    for (const a of Object.values(activities)) if (a.name && typeof a.name === "object") a.name = a.name[lang];
    Object.assign(system, structuredClone(item.system), { activities });
    system.source = { custom: "Impcraft Goods", book: "", page: "", license: "", rules: "2024" };
  } else if (isLoot) {
    system.type = { value: item.lootType ?? "gear", subtype: "" };
  } else if (isEquipment) {
    Object.assign(system, {
      attunement: "", equipped: false, proficient: null, strength: null,
      armor: { value: null, dex: null, magicalBonus: null },
      type: { value: "clothing", baseItem: "" },
      uses: { max: "", spent: 0, recovery: [] },
      activities: {}
    });
  } else if (isContainer) {
    Object.assign(system, {
      attunement: "", equipped: false,
      capacity: item.capacity.count
        ? { count: item.capacity.count, weight: { value: null, units: "lb" }, volume: { value: null, units: "cubicFoot" } }
        : { count: null, weight: { value: item.capacity.weight, units: "lb" }, volume: { value: null, units: "cubicFoot" } },
      currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }
    });
  } else {
    Object.assign(system, {
      attunement: "",
      equipped: false,
      uses: item.reusable
        ? { max: "", spent: 0, recovery: [], autoDestroy: false }
        : { max: "1", spent: 0, recovery: [], autoDestroy: true },
      type: { value: item.consumableType ?? "food", subtype: "" },
      magicalBonus: null,
      activities: buildActivity(item, lang, effects)
    });
  }
  return {
    _id: id,
    _key: `!items!${id}`,
    name: item.name[lang],
    type: isRaw ? item.docType : isLoot ? "loot" : isEquipment ? "equipment" : isContainer ? "container" : "consumable",
    img: `modules/${MODULE_ID}/assets/icons/${item.pack}/${item.img}`,
    system,
    effects,
    folder: folderId,
    sort: 0,
    ownership: { default: 0 },
    flags: {
      [MODULE_ID]: {
        key: item.key,
        pack: item.pack,
        category: item.folder,
        quality: item.quality,
        vessel: item.vessel ?? null,
        slot: item.slot ?? null,
        alcohol: item.alcohol ?? null,
        anim: item.anim ?? null,
        commission: item.commission ?? false
      }
    }
  };
}

async function buildPack(sourceFile) {
  const src = JSON.parse(await readFile(sourceFile, "utf8"));
  for (const lang of LANGS) {
    const packName = `${src.pack}-${lang}`;
    const tmp = path.join(ROOT, ".build", packName);
    await rm(tmp, { recursive: true, force: true });
    await mkdir(tmp, { recursive: true });

    const folderIds = {};
    for (const [key, f] of Object.entries(src.folders)) {
      const id = stableId(MODULE_ID, src.pack, "folder", key, lang);
      folderIds[key] = id;
      await writeFile(path.join(tmp, `folder_${key}.json`), JSON.stringify({
        _id: id, _key: `!folders!${id}`, name: f[lang], type: "Item", folder: null,
        sorting: "a", sort: f.sort, color: null, description: "", flags: {}
      }, null, 2));
    }
    for (const item of src.items) {
      item.pack = src.pack;
      const doc = buildItem(item, lang, folderIds[item.folder]);
      await writeFile(path.join(tmp, `${item.key}.json`), JSON.stringify(doc, null, 2));
    }
    const dest = path.join(ROOT, "packs", packName);
    await rm(dest, { recursive: true, force: true });
    await compilePack(tmp, dest, { log: false });
    console.log(`built ${packName}: ${src.items.length} items`);
  }
}

const files = (await readdir(path.join(ROOT, "src"))).filter(f => f.endsWith(".json"));
for (const f of files) await buildPack(path.join(ROOT, "src", f));
await rm(path.join(ROOT, ".build"), { recursive: true, force: true });
