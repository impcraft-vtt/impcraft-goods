import { registerAnimations } from "./animations.mjs";
/**
 * Impcraft · Waren
 * Applies the effects of Impcraft goods (e.g. a strong beer) directly to the
 * creature that eats or drinks them, instead of requiring the "Apply" button
 * in the chat card.
 */
const MODULE_ID = "impcraft-goods";

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "autoApplyEffects", {
    name: "IMPCRAFT-GOODS.Settings.AutoApply.Name",
    hint: "IMPCRAFT-GOODS.Settings.AutoApply.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MODULE_ID, "animations", {
    name: "IMPCRAFT-GOODS.Settings.Animations.Name",
    hint: "IMPCRAFT-GOODS.Settings.Animations.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  registerAnimations();
  // dnd5e lists only "ret" for ammunition; allow silvered arrows and bolts.
  CONFIG.DND5E.validProperties.consumable?.ammo?.add?.("sil");
});

Hooks.on("dnd5e.postUseActivity", (activity, usageConfig, results) => {
  if ( !game.settings.get(MODULE_ID, "autoApplyEffects") ) return;
  const item = activity?.item;
  if ( !item?.flags?.[MODULE_ID]?.key ) return;
  // Self-targeted healing (e.g. travel rations with temporary hit points): roll and apply directly.
  if ( (activity.type === "heal") && (activity.target?.affects?.type === "self") ) {
    applySelfHealing(activity).catch(err => console.error(`${MODULE_ID} | Could not apply healing`, err));
    return;
  }
  // Only self-targeted uses (drinking, reading). Thrown vials, oils and healing
  // keep dnd5e's normal chat flow so the effect lands on the chosen target.
  if ( activity.type !== "utility" ) return;
  const actor = activity.actor;
  if ( !actor?.isOwner ) return;
  const effects = (activity.effects ?? []).map(e => e.effect).filter(Boolean);
  if ( !effects.length ) return;
  applyToConsumer(effects, actor, results?.message).catch(err => {
    console.error(`${MODULE_ID} | Could not apply effects`, err);
    ui.notifications.warn(game.i18n.localize("IMPCRAFT-GOODS.Warnings.ApplyFailed"));
  });
});

/**
 * Roll a self-targeted heal activity and apply the result to its own actor.
 * @param {Activity} activity
 */
async function applySelfHealing(activity) {
  const actor = activity.actor;
  if ( !actor?.isOwner ) return;
  const rolls = await activity.rollDamage({}, { configure: false }, {});
  if ( !rolls?.length ) return;
  await actor.applyDamage(rolls.map(r => ({ value: r.total, type: r.options.type, properties: new Set() })), {});
}

/**
 * Apply the given effects to the consuming actor, reusing dnd5e's own
 * preparation logic so origin, sources and duration are set the same way
 * as when using the chat card's "Apply" button.
 * @param {ActiveEffect[]} effects
 * @param {Actor} actor
 * @param {ChatMessage} [message]
 */
async function applyToConsumer(effects, actor, message) {
  const Element = dnd5e.applications?.components?.EffectApplicationElement;
  const canUseSystemLogic = Element && (message instanceof ChatMessage);
  for ( const effect of effects ) {
    let data;
    if ( canUseSystemLogic ) {
      ({ data } = await Element.prototype._prepareEffectData.call({ chatMessage: message }, effect, actor));
    } else {
      data = foundry.utils.mergeObject(effect.toObject(), { disabled: false, transfer: false });
    }

    // A second mug of the same drink refreshes the effect instead of stacking it.
    const key = effect.flags?.[MODULE_ID]?.key;
    const existing = key && actor.effects.find(e => e.flags?.[MODULE_ID]?.key === key);
    if ( existing ) {
      await existing.update({
        disabled: false,
        "duration.expired": false,
        start: effect.constructor.getEffectStart?.() ?? null,
        system: { origin: data.system?.origin ?? {} }
      });
    } else {
      delete data._id;
      await ActiveEffect.implementation.create(data, { parent: actor });
    }
  }
}

/* -------------------------------------------- */
/*  Clothing slots                              */
/* -------------------------------------------- */

/**
 * Only one garment per body slot (body, cloak, head, hands, belt, feet) can be worn.
 * Equipping a second one takes off the first, so clothing bonuses cannot be stacked.
 */
Hooks.on("updateItem", (item, changes, options, userId) => {
  if ( userId !== game.user.id ) return;
  if ( foundry.utils.getProperty(changes, "system.equipped") !== true ) return;
  const slot = item.flags?.[MODULE_ID]?.slot;
  const actor = item.actor;
  if ( !slot || !actor ) return;
  const others = actor.items.filter(i => (i.id !== item.id) && i.system.equipped
    && (i.flags?.[MODULE_ID]?.slot === slot));
  if ( !others.length ) return;
  actor.updateEmbeddedDocuments("Item", others.map(i => ({ _id: i.id, "system.equipped": false })));
  ui.notifications.info(game.i18n.format("IMPCRAFT-GOODS.Notifications.SlotSwap", {
    item: item.name, others: others.map(i => i.name).join(", ")
  }));
});
