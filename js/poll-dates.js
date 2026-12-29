(function (global) {
  "use strict";

  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  /**
   * The Saturdays still to come in the given months (1 to 12), this year if any
   * are left and next year otherwise. The poll never offers a date that has gone.
   */
  function upcomingSaturdays(months, now) {
    function inYear(year) {
      return months
        .map(function (month) {
          var dates = [];
          var day = new Date(year, month - 1, 1);
          day.setDate(1 + ((6 - day.getDay() + 7) % 7));
          while (day.getMonth() === month - 1) {
            if (day > now) {
              dates.push({
                day: day.getDate(),
                value: "Saturday, " + MONTHS[month - 1] + " " + day.getDate() + ", " + year,
              });
            }
            day.setDate(day.getDate() + 7);
          }
          return { month: MONTHS[month - 1], year: year, dates: dates };
        })
        .filter(function (group) {
          return group.dates.length > 0;
        });
    }

    var thisYear = inYear(now.getFullYear());
    return thisYear.length ? thisYear : inYear(now.getFullYear() + 1);
  }

  global.CDP_POLL = { upcomingSaturdays: upcomingSaturdays };
})(window);
