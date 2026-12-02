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
});

Hooks.on("dnd5e.postUseActivity", (activity, usageConfig, results) => {
  if ( !game.settings.get(MODULE_ID, "autoApplyEffects") ) return;
  const item = activity?.item;
  if ( !item?.flags?.[MODULE_ID]?.key ) return;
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
