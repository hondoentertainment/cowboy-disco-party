(function () {
  "use strict";

  var STORAGE_KEY = "cdp-host-checklist";

  var systemStatus = document.getElementById("host-system-status");
  var checklist = document.getElementById("host-checklist");
  var shareMessage = document.getElementById("host-share-message");
  var copyInviteBtn = document.getElementById("host-copy-invite");

  var defaultItems = [
    "Set GALLERY_ADMIN_CODE in Vercel for host tools (poll results)",
    "Print party kit: invitations, QR, signs, labels (/party-kit.html)",
    "Post QR sign at the entrance",
    "Hang the Cowboy Disco Saloon sign on the door",
    "Copy and send guest invite text (below)",
    "Test gallery upload and photo booth on phone over cellular",
    "Open the TV wall, and turn off the TV’s own screen saver",
    "Open Ice Breakers full-screen at 7:15",
    "Review party-night run-of-show (/party-night.html)",
  ];

  function loadChecks() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (error) {
      return {};
    }
  }

  function saveChecks(checks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checks));
  }

  function renderChecklist() {
    if (!checklist) {
      return;
    }

    var checks = loadChecks();
    checklist.innerHTML = "";

    defaultItems.forEach(function (label, index) {
      var id = "host-check-" + index;
      var item = document.createElement("label");
      item.className = "host-check";
      item.innerHTML =
        '<input type="checkbox" id="' +
        id +
        '"' +
        (checks[id] ? " checked" : "") +
        ">" +
        "<span>" +
        label +
        "</span>";
      checklist.appendChild(item);
    });

    checklist.querySelectorAll("input").forEach(function (input) {
      input.addEventListener("change", function () {
        var next = loadChecks();
        next[input.id] = input.checked;
        saveChecks(next);
      });
    });
  }

  function loadSystemStatus() {
    if (!systemStatus) {
      return;
    }

    fetch("/api/status")
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        systemStatus.textContent = data.moderationEnabled
          ? "New photos wait in Gallery Admin until you approve them."
          : "Gallery uploads show at once. Take one down in Gallery Admin.";
      })
      .catch(function () {
        systemStatus.textContent = "Could not load system status.";
      });
  }

  if (shareMessage) {
    shareMessage.textContent =
      window.CDP && window.CDP.SHARE_MESSAGE
        ? window.CDP.SHARE_MESSAGE
        : "Cowboy Disco Party: https://cowboy-disco-party.vercel.app";
  }

  if (copyInviteBtn) {
    copyInviteBtn.addEventListener("click", function () {
      var message = shareMessage ? shareMessage.textContent : "";
      if (!message || !navigator.clipboard) {
        return;
      }
      navigator.clipboard.writeText(message).then(function () {
        copyInviteBtn.textContent = "Copied!";
        setTimeout(function () {
          copyInviteBtn.textContent = "Copy invite text";
        }, 2000);
      });
    });
  }

  renderChecklist();
  loadSystemStatus();
  setInterval(loadSystemStatus, 60000);
})();
