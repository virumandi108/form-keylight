(() => {
  "use strict";

  const crew = [
    {
      id: "wren",
      name: "Wren",
      role: "Lancer",
      bio: "A hooked spear, and no way back.",
      hp: 184,
      mp: 42,
      burst: 67,
      attack: 79,
      art: "Hooked Lunge",
      cost: 8,
      power: 148,
    },
    {
      id: "oda",
      name: "Oda",
      role: "Lantern Mage",
      bio: "Light finds the way through.",
      hp: 132,
      mp: 68,
      burst: 55,
      attack: 61,
      art: "Lantern Flare",
      cost: 12,
      power: 177,
    },
    {
      id: "tamsin",
      name: "Tamsin",
      role: "Clockwork Engineer",
      bio: "Every broken gear has a fix.",
      hp: 148,
      mp: 36,
      burst: 65,
      attack: 72,
      art: "Rivet Driver",
      cost: 7,
      power: 135,
    },
  ];
  const bossMax = 1200;
  const targets = {
    hull: {
      name: "Foundry Warden",
      max: bossMax,
      note: "Break the hull to win.",
    },
    valve: {
      name: "Pressure valve",
      max: 110,
      note: "Break to cancel the next strike.",
    },
    bell: {
      name: "Siphon bell",
      max: 145,
      note: "Repairs 55 hull HP each round.",
    },
  };
  const wardenAttacks = [
    { name: "Pincer Sweep", cue: "pincer", damage: 34 },
    { name: "Boiler Burst", cue: "boiler", damage: 24 },
    { name: "Rivet Swarm", cue: "rivet", damage: 18 },
  ];
  const $ = (selector) => document.querySelector(selector);
  const commandButtons = [...document.querySelectorAll("[data-command]")];
  const statusText = $("#battle-status");
  const actionMenu = $("#action-menu");
  const targetName = $("#target-name");
  const replay = $("#replay");
  const hitLabels = [...document.querySelectorAll(".damage-number")];
  const timers = new Set();
  let openMenu = "";
  let state = newBattle();

  function newBattle() {
    const battle = {
      heroes: crew.map(({ hp, mp, burst }) => ({
        hp,
        mp,
        burst,
        guarded: false,
      })),
      active: 0,
      turn: 1,
      target: "hull",
      valve: targets.valve.max,
      bell: targets.bell.max,
      vented: false,
      boss: bossMax,
      tonics: 3,
      ethers: 2,
      selected: "attack",
      locked: false,
      ended: false,
      message: "Wren is ready. Choose a command.",
    };
    battle.intent = planWardenAttack(battle);
    return battle;
  }

  function planWardenAttack(battle) {
    const round = battle.turn - 1;
    const move = round % wardenAttacks.length;
    const alive = battle.heroes.flatMap((unit, index) =>
      unit.hp > 0 ? [index] : [],
    );
    return {
      move,
      targets: move === 0 ? [alive[round % alive.length]] : alive,
    };
  }

  function later(callback, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, delay);
    timers.add(timer);
  }

  function bar(type, value, max, label) {
    return (
      '<div class="meter ' +
      type +
      '" role="meter" aria-label="' +
      label +
      '" aria-valuemin="0" aria-valuemax="' +
      max +
      '" aria-valuenow="' +
      value +
      '"><i style="--fill:' +
      (100 * value) / max +
      '%"></i></div>'
    );
  }

  function render() {
    $("#party-hud").innerHTML = crew
      .map((hero, index) => {
        const unit = state.heroes[index];
        const current = !state.ended && index === state.active;
        return (
          `<article class="unit" aria-current="${current}" data-unit="` +
          index +
          '"><div class="face"><img src="assets/cast/' +
          hero.id +
          '-face.png" alt="" width="224" height="224"></div><div><h2>' +
          hero.name +
          "</h2>" +
          ["hp", "mp"]
            .map(
              (stat) =>
                '<div class="stat-label">' +
                stat.toUpperCase() +
                "<span>" +
                unit[stat] +
                "/" +
                hero[stat] +
                "</span></div>" +
                bar(stat, unit[stat], hero[stat], hero.name + " " + stat),
            )
            .join("") +
          '<div class="hud-burst">BURST' +
          bar("burst", unit.burst, 100, hero.name + " Burst") +
          "</div></div></article>"
        );
      })
      .join("");
    const target = targets[state.target];
    const hp = targetHP(state.target);
    targetName.textContent = target.name;
    targetName.disabled =
      state.locked || state.ended || (!state.valve && !state.bell);
    targetName.setAttribute(
      "aria-label",
      target.name + ". Select next target.",
    );
    targetName.title =
      target.note + (targetName.disabled ? "" : " Select next target.");
    const gauge = $("#battle-hp");
    gauge.setAttribute("aria-label", target.name + " HP");
    gauge.setAttribute("aria-valuemax", target.max);
    gauge.setAttribute("aria-valuenow", hp);
    gauge.firstElementChild.style.setProperty(
      "--fill",
      (100 * hp) / target.max + "%",
    );
    const intent = state.intent;
    const warning =
      state.vented && !state.ended
        ? "Pressure vented · next strike interrupted"
        : intent
          ? "Next: " +
            wardenAttacks[intent.move].name +
            " → " +
            intent.targets.map((i) => crew[i].name).join(", ")
          : "";
    const intentLabel = $("#warden-intent");
    if (intentLabel.textContent !== warning) intentLabel.textContent = warning;
    if (!state.locked || !intent)
      $(".battle-stage").removeAttribute("data-windup");
    statusText.textContent = state.message;
    window.foundryStage?.sync(state);
    commandButtons.forEach((button) => {
      button.disabled = state.locked || state.ended;
      button.classList.toggle(
        "chosen",
        button.dataset.command === state.selected,
      );
      if (button.hasAttribute("aria-expanded"))
        button.setAttribute(
          "aria-expanded",
          String(button.dataset.command === openMenu),
        );
    });
    $("#battle-result").hidden = !state.ended;
  }

  function closeMenu(restoreFocus = false) {
    const trigger = commandButtons.find(
      (button) => button.dataset.command === openMenu,
    );
    openMenu = "";
    actionMenu.hidden = true;
    if (trigger) {
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus({ preventScroll: true });
    }
  }

  function menuButton(label, meta, disabled, callback) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-action";
    button.disabled = disabled;
    button.innerHTML = "<span>" + label + "</span><small>" + meta + "</small>";
    button.addEventListener("click", () => {
      battleSound.unlock();
      callback();
    });
    actionMenu.append(button);
  }

  function showMenu(kind) {
    if (openMenu === kind) {
      closeMenu(true);
      return;
    }
    const hero = crew[state.active],
      unit = state.heroes[state.active];
    openMenu = kind;
    actionMenu.innerHTML =
      '<div class="menu-top"><h3 id="menu-heading">' +
      hero.name +
      " / " +
      (kind === "arts" ? "Arts" : "Item") +
      '</h3><button type="button" aria-label="Close command menu">×</button></div>';
    actionMenu.querySelector("button").onclick = () => closeMenu(true);
    if (kind === "arts") {
      menuButton(hero.art, hero.cost + " MP", unit.mp < hero.cost, () =>
        act("art"),
      );
      menuButton("Burst strike", unit.burst + "/100", unit.burst < 100, () =>
        act("burst"),
      );
    } else {
      menuButton(
        "Steam tonic",
        "+75 HP · ×" + state.tonics,
        state.tonics < 1 || unit.hp === hero.hp,
        () => act("tonic"),
      );
      menuButton(
        "Blue ether",
        "+24 MP · ×" + state.ethers,
        state.ethers < 1 || unit.mp === hero.mp,
        () => act("ether"),
      );
      if (unit.hp === hero.hp && unit.mp === hero.mp) {
        const note = document.createElement("p");
        note.className = "menu-note";
        note.textContent = hero.name + " has full HP and MP.";
        actionMenu.append(note);
      }
    }
    actionMenu.hidden = false;
    render();
    (
      actionMenu.querySelector(".menu-action:enabled") ||
      actionMenu.querySelector("button")
    ).focus({ preventScroll: true });
  }

  hitLabels.forEach((label) =>
    label.addEventListener("animationend", () =>
      label.classList.remove("strike"),
    ),
  );
  function effect(text, key = "hull", tone = "hit", slot = 0) {
    const number = hitLabels[slot];
    const point = window.foundryStage?.anchor(key);
    const fallback = {
      wren: 14,
      oda: 27,
      tamsin: 40,
      hull: 77,
      valve: 79,
      bell: 91,
    };
    number.classList.remove("strike");
    number.style.left = point ? point.x + "px" : fallback[key] + "%";
    number.style.top = point
      ? point.y - Math.min(38, $(".battle-stage").clientHeight * 0.045) + "px"
      : "55%";
    number.dataset.tone = tone;
    number.dataset.target = key;
    number.textContent = text;
    void number.offsetWidth;
    number.classList.add("strike");
  }

  function ready(message = "") {
    state.locked = false;
    state.message =
      (message ? message + " " : "") + crew[state.active].name + " is ready.";
    render();
  }

  function enemyTurn() {
    const { move, targets } = state.intent;
    const attack = wardenAttacks[move];
    const interrupted = state.vented;
    const duration = interrupted ? 1100 : 1500;
    const contact = 0.48;
    state.intent = null;
    state.message = interrupted
      ? "The broken valve dumps the Warden’s pressure."
      : attack.name + "!";
    window.foundryStage?.play({
      actor: 3,
      kind: interrupted ? "vent" : attack.cue,
      target: interrupted ? "hull" : crew[targets[0]].id,
      targets: interrupted ? [] : targets,
      guarded: targets.filter((i) => state.heroes[i].guarded),
      duration: duration / 1000,
      contact,
    });
    render();
    later(() => {
      if (!interrupted) {
        const losses = targets.map((i) => {
          const unit = state.heroes[i];
          const loss = Math.min(
            unit.hp,
            Math.floor(attack.damage * (unit.guarded ? 0.35 : 1)),
          );
          unit.hp -= loss;
          return loss;
        });
        targets.forEach((i, slot) => {
          effect(
            "−" + losses[slot],
            crew[i].id,
            state.heroes[i].guarded ? "guard" : "hurt",
            slot,
          );
        });
        state.message =
          attack.name +
          " · " +
          targets.map((i, j) => crew[i].name + " −" + losses[j]).join(" / ");
        battleSound.play(attack.cue);
      } else {
        effect("VENT", "hull");
        battleSound.play("boiler");
      }
      state.heroes.forEach((unit) => {
        unit.guarded = false;
      });
      render();
    }, duration * contact);
    later(() => {
      if (state.heroes.every((unit) => unit.hp === 0)) {
        finish(false);
        return;
      }
      let report = interrupted ? "The crew is clear." : "";
      if (state.bell > 0 && state.boss < bossMax) {
        const repair = Math.min(55, bossMax - state.boss);
        state.boss += repair;
        report = "Siphon Bell restores " + repair + " hull HP.";
      }
      state.vented = false;
      state.turn++;
      state.active = state.heroes.findIndex((unit) => unit.hp > 0);
      state.intent = planWardenAttack(state);
      ready(report);
    }, duration + 100);
  }

  function finish(won) {
    state.ended = true;
    state.locked = false;
    state.message = won
      ? "Warden broken. The foundry falls quiet."
      : "The crew falls back. Try the encounter again.";
    $("#result-title").textContent = won ? "Warden defeated" : "Party defeated";
    render();
    replay.focus({ preventScroll: true });
  }

  function act(action) {
    if (state.locked || state.ended) return;
    closeMenu();
    const hero = crew[state.active],
      unit = state.heroes[state.active];
    let damage = 0;
    let result = "";
    let restored = 0;
    if (action === "attack") {
      damage = hero.attack;
      result = hero.name + " attacks for " + damage + ".";
    } else if (action === "guard") {
      unit.guarded = true;
      result = hero.name + " braces for the Warden.";
    } else if (action === "art") {
      if (unit.mp < hero.cost) return;
      unit.mp -= hero.cost;
      damage = hero.power;
      result = hero.art + " deals " + damage + ".";
    } else if (action === "burst") {
      if (unit.burst < 100) return;
      damage = hero.power * 2;
      unit.burst = 0;
      result = hero.name + " unleashes BURST for " + damage + ".";
    } else if (action === "tonic") {
      if (state.tonics <= 0 || unit.hp === hero.hp) return;
      state.tonics--;
      restored = Math.min(75, hero.hp - unit.hp);
      unit.hp += restored;
      result = hero.name + " recovers " + restored + " HP.";
    } else if (action === "ether") {
      if (state.ethers <= 0 || unit.mp === hero.mp) return;
      state.ethers--;
      restored = Math.min(24, hero.mp - unit.mp);
      unit.mp += restored;
      result = hero.name + " recovers " + restored + " MP.";
    } else return;
    state.locked = true;
    if (action !== "burst")
      unit.burst = Math.min(100, unit.burst + (action === "guard" ? 26 : 19));
    const targetKey = state.target;
    const duration =
      action === "burst" ? 1820 : action === "art" ? 1600 : damage ? 1300 : 900;
    const contact = 0.47;
    window.foundryStage?.play({
      actor: state.active,
      kind: action,
      target: damage ? targetKey : hero.id,
      duration: duration / 1000,
      contact,
    });
    state.message = damage
      ? hero.name + " aims at " + targets[targetKey].name + "."
      : result;
    render();
    later(() => {
      if (damage) {
        const prop = targetKey === "hull" ? "boss" : targetKey;
        const loss = Math.min(state[prop], damage);
        state[prop] -= loss;
        result =
          (action === "art"
            ? hero.art
            : action === "burst"
              ? hero.name + "’s burst"
              : hero.name) +
          " hits " +
          targets[targetKey].name +
          " for " +
          loss +
          ".";
        effect("−" + loss, targetKey, action);
        if (state[prop] === 0) {
          if (targetKey === "valve") {
            state.vented = true;
            result = "Valve ruptured. The next strike is interrupted.";
          }
          if (targetKey === "bell")
            result = "Siphon Bell disabled. Hull repairs have stopped.";
          if (targetKey === "hull") state.intent = null;
          state.target = "hull";
        }
      } else {
        effect(
          action === "guard"
            ? "GUARD"
            : "+" + restored + (action === "tonic" ? " HP" : " MP"),
          hero.id,
          action,
        );
      }
      state.message = result;
      battleSound.play(action === "art" ? hero.id : action);
      render();
    }, duration * contact);
    const next = state.heroes.findIndex(
      (member, i) => i > state.active && member.hp > 0,
    );
    later(() => {
      if (state.boss === 0) {
        finish(true);
        return;
      }
      if (next < 0) {
        if (!state.vented)
          $(".battle-stage").dataset.windup =
            wardenAttacks[state.intent.move].cue;
        later(enemyTurn, 280);
        return;
      }
      state.active = next;
      ready(result);
    }, duration);
  }

  function command(kind) {
    if (state.locked || state.ended) return;
    battleSound.unlock();
    state.selected = kind;
    if (kind === "arts" || kind === "item") showMenu(kind);
    else act(kind);
  }

  function resetBattle() {
    window.foundryStage?.clear();
    battleSound.clearEffects();
    timers.forEach(clearTimeout);
    timers.clear();
    closeMenu();
    hitLabels.forEach((label) => label.classList.remove("strike"));
    state = newBattle();
    render();
  }

  function targetHP(key) {
    return key === "hull" ? state.boss : state[key];
  }

  function selectTarget(key) {
    if (
      state.locked ||
      state.ended ||
      !Object.hasOwn(targets, key) ||
      targetHP(key) <= 0
    )
      return;
    state.target = key;
    state.message = targets[key].name + ". " + targets[key].note;
    render();
  }

  $("#foundry-field").addEventListener("foundry-target", (event) =>
    selectTarget(event.detail),
  );
  targetName.addEventListener("click", () => {
    const available = Object.keys(targets).filter((key) => targetHP(key) > 0);
    selectTarget(
      available[(available.indexOf(state.target) + 1) % available.length],
    );
  });

  commandButtons.forEach((button) =>
    button.addEventListener("click", () => command(button.dataset.command)),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openMenu) closeMenu(true);
  });
  document.addEventListener("pointerdown", (event) => {
    if (openMenu && !event.target.closest(".command-area")) closeMenu();
  });
  replay.addEventListener("click", () => {
    resetBattle();
    commandButtons[0].focus({ preventScroll: true });
  });
  render();
  foundryBoot.controlsReady();
})();
