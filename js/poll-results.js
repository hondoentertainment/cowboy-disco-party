(function () {
  "use strict";

  var adminCode = sessionStorage.getItem("cdp-admin-code") || "";

  var codeForm = document.getElementById("poll-results-code-form");
  var codeInput = document.getElementById("poll-results-code");
  var panel = document.getElementById("poll-results-panel");
  var status = document.getElementById("poll-results-status");
  var datesEl = document.getElementById("poll-results-dates");
  var entriesEl = document.getElementById("poll-results-entries");
  var summaryEl = document.getElementById("poll-results-summary");

  function setStatus(message, type) {
    if (!status) {
      return;
    }
    status.textContent = message;
    status.className = "form-note" + (type ? " form-note--" + type : "");
  }

  // Guests type these values, so they only ever go in as text.
  function textEl(tag, text, className) {
    var el = document.createElement(tag);
    el.textContent = text;
    if (className) {
      el.className = className;
    }
    return el;
  }

  function labelled(label, text) {
    var el = document.createElement("p");
    el.append(textEl("strong", label), " " + text);
    return el;
  }

  function renderResults(data) {
    if (summaryEl) {
      summaryEl.textContent =
        data.totalResponses === 1
          ? "1 response received"
          : data.totalResponses + " responses received";
    }

    if (datesEl) {
      datesEl.innerHTML = "";
      var ranked = data.rankedDates || [];

      if (ranked.length === 0) {
        datesEl.innerHTML = '<p class="poll-results-empty">No date votes yet.</p>';
      } else {
        ranked.forEach(function (item, index) {
          var row = document.createElement("li");
          row.className = "poll-results-date";
          row.append(
            textEl("span", String(index + 1), "poll-results-date__rank"),
            textEl("span", item.date, "poll-results-date__label"),
            textEl("span", item.count + (item.count === 1 ? " vote" : " votes"), "poll-results-date__count")
          );
          datesEl.appendChild(row);
        });
      }
    }

    if (entriesEl) {
      entriesEl.innerHTML = "";
      var entries = data.entries || [];

      if (entries.length === 0) {
        entriesEl.innerHTML = '<p class="poll-results-empty">No feedback yet.</p>';
        return;
      }

      entries.forEach(function (entry) {
        var card = document.createElement("article");
        card.className = "poll-results-entry";
        card.appendChild(textEl("h3", entry.name));
        if (entry.email) {
          card.appendChild(textEl("p", entry.email, "poll-results-entry__email"));
        }
        card.appendChild(labelled("Dates:", (entry.dates || []).join(", ")));
        card.appendChild(
          entry.feedback ? labelled("Feedback:", entry.feedback) : textEl("p", "No written feedback.")
        );
        entriesEl.appendChild(card);
      });
    }
  }

  function loadResults() {
    if (!adminCode) {
      return;
    }

    return fetch("/api/poll", {
      headers: { "x-admin-code": adminCode },
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            throw new Error(data.error || "Could not load poll results.");
          }
          return data;
        });
      })
      .then(function (data) {
        renderResults(data);
        setStatus("");
      })
      .catch(function (error) {
        setStatus(error.message, "error");
      });
  }

  if (codeForm && codeInput) {
    if (adminCode) {
      codeInput.value = adminCode;
      if (panel) {
        panel.classList.remove("is-hidden");
      }
      loadResults();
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
      setStatus("Loading results…");
      loadResults();
    });
  }
})();
