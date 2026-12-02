// Optional JB2A animations via Sequencer.
// Each list is tried in order; the first path present in the Sequencer database wins.
// Patreon-only paths come first, a path that also exists in JB2A Free comes last.
const MODULE_ID = "impcraft-goods";

const FLASK = ["jb2a.throwable.throw.flask.01.white", "jb2a.throwable.throw.flask.01.orange"];
const BOMB = ["jb2a.throwable.throw.bomb.01.black"];

const ANIMS = {
  acid: { projectile: FLASK, impact: ["jb2a.liquid.splash.bright_green", "jb2a.explosion.top_fracture.flask.01"] },
  fire: { projectile: ["jb2a.throwable.throw.flask.01.orange"], impact: ["jb2a.explosion.01.orange"] },
  frost: { projectile: FLASK, impact: ["jb2a.ice_spikes.radial.burst.white", "jb2a.explosion.04.blue"] },
  thunder: { projectile: BOMB, impact: ["jb2a.thunderwave.center.blue", "jb2a.shatter.blue"] },
  flash: { projectile: FLASK, impact: ["jb2a.explosion.01.yellow", "jb2a.explosion.03.blueyellow"] },
  sticky: { projectile: FLASK, impact: ["jb2a.liquid.splash.brown", "jb2a.explosion.top_fracture.flask.01"] },
  stink: { projectile: BOMB, impact: ["jb2a.fumes.toxic.green", "jb2a.fumes.04.complete.grey"] },
  heal: { onTarget: ["jb2a.healing_generic.200px.green"] },
  elixir: { onSelf: ["jb2a.shimmer.01.green", "jb2a.shimmer.01.blue"] },
  silver: { onSelf: ["jb2a.shimmer.01.blue"] },
  arrow: { missile: ["jb2a.arrow.physical.white.01"] },
  bolt: { missile: ["jb2a.bolt.physical.white", "jb2a.bolt.physical.orange"] },
  "fire-arrow": { missile: ["jb2a.arrow.fire.orange", "jb2a.fire_bolt.orange"] },
  "fire-bolt": { missile: ["jb2a.bolt.fire.orange", "jb2a.fire_bolt.orange"] }
};

function enabled() {
  if ( !game.settings.get(MODULE_ID, "animations") ) return false;
  const active = id => game.modules.get(id)?.active;
  return active("sequencer") && (active("jb2a_patreon") || active("JB2A_DnD5e")) && (typeof Sequence !== "undefined");
}

const pick = list => list?.find(p => Sequencer.Database.entryExists(p));
const animKey = item => item?.flags?.[MODULE_ID]?.anim;
const tokenOf = actor => actor?.getActiveTokens?.()[0] ?? null;

/**
 * Play the animation registered under `key` from the source token to the targets.
 * @param {string} key
 * @param {Token|null} source
 * @param {Token[]} targets
 */
export function playAnimation(key, source, targets = []) {
  const def = ANIMS[key];
  if ( !def || !enabled() ) return;
  try {
    const seq = new Sequence({ moduleName: MODULE_ID, softFail: true });
    let added = false;
    if ( def.onSelf && source ) {
      const file = pick(def.onSelf);
      if ( file ) { seq.effect().file(file).atLocation(source).scaleToObject(1.6); added = true; }
    }
    if ( def.onTarget ) {
      const file = pick(def.onTarget);
      for ( const t of (targets.length ? targets : [source]).filter(Boolean) ) {
        if ( file ) { seq.effect().file(file).atLocation(t).scaleToObject(1.6); added = true; }
      }
    }
    if ( (def.missile || def.projectile) && source ) {
      const fly = pick(def.missile ?? def.projectile);
      const impact = pick(def.impact);
      for ( const t of targets ) {
        if ( fly ) {
          const e = seq.effect().file(fly).atLocation(source).stretchTo(t);
          if ( impact ) e.waitUntilFinished(-300);
          added = true;
        }
        if ( impact ) { seq.effect().file(impact).atLocation(t).scaleToObject(2); added = true; }
      }
    }
    if ( added ) seq.play();
  } catch(err) {
    console.warn(`${MODULE_ID} | Animation "${key}" could not be played`, err);
  }
}

export function registerAnimations() {
  // Thrown vials, healing, elixirs, oils.
  Hooks.on("dnd5e.postUseActivity", activity => {
    const key = animKey(activity?.item);
    if ( !key ) return;
    const source = tokenOf(activity.actor);
    const targets = [...game.user.targets];
    if ( ANIMS[key]?.projectile && !targets.length ) return;
    playAnimation(key, source, targets);
  });

  // Bows and crossbows: the ammunition's animation wins over the weapon's.
  // Modules that already animate weapon attacks take precedence, so arrows don't fly twice.
  const WEAPON_ANIMATORS = ["darsh-animations", "autoanimations"];
  Hooks.on("dnd5e.rollAttack", (rolls, data) => {
    if ( WEAPON_ANIMATORS.some(id => game.modules.get(id)?.active) ) return;
    const activity = data?.subject;
    const item = activity?.item;
    if ( !item ) return;
    const ammoId = rolls?.[0]?.options?.ammunition;
    const ammo = ammoId ? item.actor?.items.get(ammoId) : null;
    const key = animKey(ammo) ?? animKey(item);
    if ( !key || !ANIMS[key]?.missile ) return;
    const targets = [...game.user.targets];
    if ( !targets.length ) return;
    playAnimation(key, tokenOf(item.actor), targets);
  });
}
