/**
 * The photo hunt: what to find, and who has found it. Used by the hunt page,
 * the booth and the TV. Change the prompts here; keep an id once it has photos.
 */
(function (global) {
  "use strict";

  var PROMPTS = [
    { id: "fringe", text: "The longest fringe in the room" },
    { id: "boots", text: "Three pairs of boots in a row" },
    { id: "mirror-ball", text: "Yourself in a mirror ball" },
    { id: "two-step", text: "A two-step in full swing" },
    { id: "hat-swap", text: "Two people wearing each other’s hats" },
    { id: "sparkle-denim", text: "Sequins and denim on one person" },
    { id: "stranger", text: "You with someone you just met" },
    { id: "finger-guns", text: "Finger guns, at least four" },
    { id: "slow-dance", text: "The best slow dance" },
    { id: "buckle", text: "The biggest belt buckle" },
    { id: "disco-point", text: "A perfect disco point" },
    { id: "whole-posse", text: "A posse of six or more" },
  ];

  /** Newest photo for each prompt. Photos arrive newest first. */
  function found(photos) {
    var byId = {};
    photos.forEach(function (photo) {
      if (photo.hunt && !byId[photo.hunt]) byId[photo.hunt] = photo;
    });
    return PROMPTS.filter(function (prompt) {
      return byId[prompt.id];
    }).reduce(function (all, prompt) {
      all[prompt.id] = byId[prompt.id];
      return all;
    }, {});
  }

  /** Guests by how many different prompts they found. Unnamed photos count for the room only. */
  function leaders(photos) {
    var known = {};
    PROMPTS.forEach(function (prompt) {
      known[prompt.id] = true;
    });
    var guests = {};
    photos.forEach(function (photo) {
      var key = String(photo.name || "").trim().toLowerCase();
      if (!known[photo.hunt] || !key || key === "guest" || key === "anonymous") return;
      guests[key] = guests[key] || { name: photo.name.trim(), ids: {} };
      guests[key].ids[photo.hunt] = true;
    });
    return Object.keys(guests)
      .map(function (key) {
        return { name: guests[key].name, count: Object.keys(guests[key].ids).length };
      })
      .sort(function (a, b) {
        return b.count - a.count || a.name.localeCompare(b.name);
      });
  }

  function prompt(id) {
    return PROMPTS.find(function (item) {
      return item.id === id;
    });
  }

  function isVideo(photo) {
    return photo.mediaType === "video" || String(photo.contentType || "").indexOf("video/") === 0;
  }

  global.CDP_HUNT = { PROMPTS: PROMPTS, found: found, leaders: leaders, prompt: prompt, isVideo: isVideo };
})(window);
