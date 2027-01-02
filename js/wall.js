/** The TV: the newest photos on one side, the hunt filling in on the other. */
(function () {
  "use strict";

  var PHOTO_MS = 8000;
  var VIDEO_MS = 20000;
  var FOUND_MS = 12000;
  var REFRESH_MS = 15000;

  var Hunt = window.CDP_HUNT;
  var $ = function (id) {
    return document.getElementById(id);
  };
  var image = $("wall-image");
  var video = $("wall-video");

  var photos = [];
  var arrivals = [];
  var currentId = null;
  var timer = null;
  var loaded = false;

  function show(element, visible) {
    element.classList.toggle("is-hidden", !visible);
  }

  function showPhoto(photo, isNew) {
    clearTimeout(timer);
    currentId = photo ? photo.id : null;
    var isVideo = photo && Hunt.isVideo(photo);
    video.pause();
    video.removeAttribute("src");
    show(image, photo && !isVideo);
    show(video, isVideo);
    show($("wall-empty"), !photo);
    if (!photo) {
      $("wall-caption").textContent = "";
      return;
    }
    if (isVideo) {
      video.src = photo.url;
      video.play().catch(function () {
        /* Muted videos play by themselves; if not, the next photo follows. */
      });
    } else {
      image.src = photo.url;
    }
    var prompt = Hunt.prompt(photo.hunt);
    var found = prompt && isNew;
    $("wall-caption").textContent =
      (prompt ? prompt.text : photo.caption || "") + (photo.name ? (prompt || photo.caption ? " · " : "") + photo.name : "");
    $("wall-stage").classList.toggle("is-found", Boolean(found));
    show($("wall-found"), found);
    timer = setTimeout(next, isVideo ? VIDEO_MS : found ? FOUND_MS : PHOTO_MS);
  }

  function next() {
    if (arrivals.length) {
      showPhoto(arrivals.shift(), true);
      return;
    }
    var at = photos.findIndex(function (photo) {
      return photo.id === currentId;
    });
    showPhoto(photos[(at + 1) % photos.length]);
  }

  function renderBoard() {
    var found = Hunt.found(photos);
    var count = Object.keys(found).length;
    $("wall-progress").textContent =
      count === Hunt.PROMPTS.length ? "All found!" : count + " of " + Hunt.PROMPTS.length + " found";
    var board = $("wall-board");
    board.textContent = "";
    Hunt.PROMPTS.forEach(function (prompt) {
      var tile = document.createElement("li");
      var photo = found[prompt.id];
      if (photo) {
        var img = document.createElement("img");
        img.src = photo.url;
        img.alt = prompt.text + ", found";
        tile.appendChild(img);
      } else {
        tile.textContent = prompt.text;
      }
      board.appendChild(tile);
    });
    var leader = Hunt.leaders(photos)[0];
    $("wall-leader").textContent = leader ? leader.name + " leads with " + leader.count : "Nobody has found one yet";
  }

  function refresh() {
    return fetch("/api/photos")
      .then(function (response) {
        if (!response.ok) throw new Error("Unavailable");
        return response.json();
      })
      .then(function (data) {
        var ids = function (list) {
          return new Set(
            list.map(function (photo) {
              return photo.id;
            })
          );
        };
        var before = ids(photos);
        photos = data.photos || [];
        var now = ids(photos);
        if (loaded) {
          arrivals = arrivals.concat(
            photos
              .filter(function (photo) {
                return !before.has(photo.id);
              })
              .reverse()
          );
        }
        // A photo the host took down must not come up, or stay up.
        arrivals = arrivals.filter(function (photo) {
          return now.has(photo.id);
        });
        renderBoard();
        if (!photos.length) showPhoto(null);
        else if (!currentId || !now.has(currentId)) next();
        loaded = true;
        show($("wall-offline"), false);
      })
      .catch(function () {
        show($("wall-offline"), true);
      });
  }

  function keepScreenOn() {
    if (navigator.wakeLock && document.visibilityState === "visible") {
      navigator.wakeLock.request("screen").catch(function () {
        /* The TV's own settings decide then. */
      });
    }
  }

  keepScreenOn();
  document.addEventListener("visibilitychange", keepScreenOn);
  refresh();
  setInterval(refresh, REFRESH_MS);
})();
