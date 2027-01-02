(function () {
  "use strict";

  var Hunt = window.CDP_HUNT;
  var grid = document.getElementById("hunt-grid");
  var progress = document.getElementById("hunt-progress");
  var bar = document.getElementById("hunt-bar");
  var leadersBox = document.getElementById("hunt-leaders");
  var leadersList = document.getElementById("hunt-leaders-list");
  var partyOver = document.documentElement.classList.contains("party-over");

  function card(prompt, photo) {
    var item = document.createElement("li");
    item.className = "hunt-card" + (photo ? " hunt-card--found" : "");
    if (photo) {
      var img = document.createElement("img");
      img.src = photo.url;
      img.alt = prompt.text;
      img.loading = "lazy";
      item.appendChild(img);
    }
    var body = document.createElement("div");
    body.className = "hunt-card__body";
    var title = document.createElement("h2");
    title.textContent = prompt.text;
    body.appendChild(title);
    if (photo) {
      var by = document.createElement("p");
      by.textContent = "Found by " + (photo.name || "a guest");
      body.appendChild(by);
    }
    if (!partyOver) {
      var link = document.createElement("a");
      link.className = "btn " + (photo ? "btn--ghost" : "btn--primary");
      link.href = "booth.html?hunt=" + prompt.id;
      link.textContent = photo ? "Beat it" : "Snap it";
      link.setAttribute("aria-label", link.textContent + ": " + prompt.text);
      body.appendChild(link);
    } else if (!photo) {
      var missed = document.createElement("p");
      missed.textContent = "The one that got away";
      body.appendChild(missed);
    }
    item.appendChild(body);
    return item;
  }

  function render(photos) {
    var found = Hunt.found(photos);
    var count = Object.keys(found).length;
    var total = Hunt.PROMPTS.length;
    progress.textContent = count === total ? "All " + total + " found!" : count + " of " + total + " found";
    bar.max = total;
    bar.value = count;
    grid.textContent = "";
    Hunt.PROMPTS.forEach(function (prompt) {
      grid.appendChild(card(prompt, found[prompt.id]));
    });

    var leaders = Hunt.leaders(photos).slice(0, 5);
    leadersList.textContent = "";
    leaders.forEach(function (guest) {
      var row = document.createElement("li");
      row.textContent = guest.name + ", " + guest.count + " found";
      leadersList.appendChild(row);
    });
    leadersBox.classList.toggle("is-hidden", leaders.length === 0);
  }

  function load() {
    return fetch("/api/photos")
      .then(function (response) {
        if (!response.ok) throw new Error("Unavailable");
        return response.json();
      })
      .then(function (data) {
        render(data.photos || []);
      })
      .catch(function () {
        if (!grid.children.length) render([]);
        progress.textContent = "Could not load the photos. Trying again…";
      });
  }

  load();
  setInterval(load, 20000);
})();
