(function () {
  "use strict";

  var toggle = document.querySelector(".nav__toggle");
  var menu = document.getElementById("nav-menu");

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      menu.classList.toggle("is-open", !open);
    });

    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
        menu.classList.remove("is-open");
      });
    });
  }

  var codeForm = document.getElementById("admin-code-form");
  var codeInput = document.getElementById("admin-code");
  var panel = document.getElementById("admin-panel");
  var status = document.getElementById("admin-status");
  var listEl = document.getElementById("admin-pending-list");
  var shownEl = document.getElementById("admin-shown-list");
  var adminCode = sessionStorage.getItem("cdp-admin-code") || "";

  function setStatus(message, type) {
    if (!status) {
      return;
    }
    status.textContent = message;
    status.className = "form-note" + (type ? " form-note--" + type : "");
  }

  // Guests type names and captions, so they only ever go in as text.
  function photoCard(photo, actions) {
    var isVideo =
      photo.mediaType === "video" ||
      (photo.contentType && photo.contentType.indexOf("video/") === 0);
    var card = document.createElement("article");
    card.className = "admin-card";

    var media = document.createElement(isVideo ? "video" : "img");
    media.src = photo.url;
    if (isVideo) {
      media.controls = true;
      media.muted = true;
      media.playsInline = true;
      media.preload = "metadata";
    } else {
      media.alt = "Upload by " + photo.name;
      media.loading = "lazy";
    }

    var body = document.createElement("div");
    body.className = "admin-card__body";
    var title = document.createElement("h3");
    title.textContent = (isVideo ? "Video · " : "") + photo.name;
    body.appendChild(title);
    if (photo.caption) {
      var caption = document.createElement("p");
      caption.textContent = photo.caption;
      body.appendChild(caption);
    }

    var row = document.createElement("div");
    row.className = "admin-card__actions";
    actions.forEach(function (action) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn--" + (action.name === "approve" ? "primary" : "secondary");
      button.dataset.action = action.name;
      button.dataset.id = photo.id;
      button.textContent = action.label;
      row.appendChild(button);
    });
    body.appendChild(row);
    card.append(media, body);
    return card;
  }

  function renderList(target, photos, actions, emptyText) {
    if (!target) {
      return;
    }
    target.innerHTML = "";
    if (!photos.length) {
      var empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = emptyText;
      target.appendChild(empty);
      return;
    }
    photos.forEach(function (photo) {
      target.appendChild(photoCard(photo, actions));
    });
  }

  function renderPhotos(data) {
    renderList(
      listEl,
      data.pending || [],
      [
        { name: "approve", label: "Approve" },
        { name: "reject", label: "Reject" },
      ],
      "No photos waiting for review."
    );
    renderList(
      shownEl,
      data.shown || [],
      [{ name: "reject", label: "Take down" }],
      "No photos in the gallery yet."
    );
  }

  function loadPending() {
    if (!adminCode) {
      return;
    }

    return fetch("/api/gallery-admin", { headers: { "x-admin-code": adminCode } })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            throw new Error(data.error || "Could not load the photos.");
          }
          return data;
        });
      })
      .then(function (data) {
        renderPhotos(data);
        setStatus("");
      })
      .catch(function (error) {
        setStatus(error.message, "error");
      });
  }

  function reviewPhoto(id, action) {
    return fetch("/api/gallery-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-code": adminCode },
      body: JSON.stringify({ id: id, action: action }),
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          throw new Error(data.error || "Action failed.");
        }
        return data;
      });
    });
  }

  if (codeForm && codeInput) {
    if (adminCode) {
      codeInput.value = adminCode;
      if (panel) {
        panel.classList.remove("is-hidden");
      }
      loadPending();
    }

    codeForm.addEventListener("submit", function (event) {
      event.preventDefault();
      adminCode = codeInput.value.trim();
      if (!adminCode) {
        setStatus("Enter the admin code.", "error");
        return;
      }

      sessionStorage.setItem("cdp-admin-code", adminCode);
      if (panel) {
        panel.classList.remove("is-hidden");
      }
      setStatus("Loading photos…");
      loadPending();
    });
  }

  if (panel) {
    panel.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-action]");
      if (!button) {
        return;
      }

      var id = button.getAttribute("data-id");
      var action = button.getAttribute("data-action");
      button.disabled = true;

      reviewPhoto(id, action)
        .then(loadPending)
        .then(function () {
          setStatus(
            action === "approve" ? "Photo approved." : "Photo taken out of the gallery.",
            "success"
          );
        })
        .catch(function (error) {
          setStatus(error.message, "error");
          button.disabled = false;
        });
    });
  }
})();
