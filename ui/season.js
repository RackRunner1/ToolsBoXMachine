// Seasonal highlight: from December 20th until January 1st at 4:30 AM
// (visitor's local time), the New Year Countdown card moves first and
// gets a gold accent.
(function () {
  var now = new Date();
  var month = now.getMonth(); // 0 = January, 11 = December
  var day = now.getDate();
  var minutes = now.getHours() * 60 + now.getMinutes();
  if (
    (month === 11 && day >= 20) ||
    (month === 0 && day === 1 && minutes < 4 * 60 + 30)
  ) {
    document.documentElement.setAttribute("data-season", "new-year");
  }
})();
